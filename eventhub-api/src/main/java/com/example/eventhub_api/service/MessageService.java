package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.CreateMessageRequest;
import com.example.eventhub_api.dto.MessageResponse;
import com.example.eventhub_api.model.BookingStatus;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.Message;
import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.repository.MessageRepository;
import com.example.eventhub_api.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class MessageService {

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public MessageResponse sendMessage(CreateMessageRequest request) {
        User sender = userRepository.findById(request.getSenderId())
                .orElseThrow(() -> new IllegalArgumentException("Sender not found"));
        User recipient = userRepository.findById(request.getRecipientId())
                .orElseThrow(() -> new IllegalArgumentException("Recipient not found"));

        Event event = null;
        if (request.getEventId() != null) {
            event = eventRepository.findById(request.getEventId())
                    .orElseThrow(() -> new IllegalArgumentException("Event not found"));
        }

        validateMessagePermission(sender, recipient, event);

        Message message = Message.builder()
                .sender(sender)
                .recipient(recipient)
                .event(event)
                .subject(request.getSubject())
                .body(request.getBody())
                .sentAt(LocalDateTime.now())
                .senderDeleted(false)
                .recipientDeleted(false)
                .build();

        return mapToResponse(messageRepository.save(message));
    }

    private void validateMessagePermission(User sender, User recipient, Event event) {
        if (sender.getRole() == Role.ADMIN) {
            validateAdminReply(sender, recipient, event);
            return;
        }

        if (event == null) {
            throw new IllegalArgumentException("Select an event before sending a message");
        }

        if (sender.getRole() == Role.ATTENDEE) {
            if (!event.getOrganizer().getId().equals(recipient.getId())) {
                throw new IllegalArgumentException("Attendees can only message the organizer of the selected event");
            }

            if (!bookingRepository.existsByAttendeeIdAndEventIdAndBookingStatusNot(
                    sender.getId(),
                    event.getId(),
                    BookingStatus.CANCELLED
            )) {
                throw new IllegalArgumentException("You can message the organizer only after booking this event");
            }

            return;
        }

        if (sender.getRole() == Role.ORGANIZER) {
            if (!event.getOrganizer().getId().equals(sender.getId())) {
                throw new IllegalArgumentException("Organizers can reply only about events they manage");
            }

            if (!bookingRepository.existsByAttendeeIdAndEventIdAndBookingStatusNot(
                    recipient.getId(),
                    event.getId(),
                    BookingStatus.CANCELLED
            )) {
                throw new IllegalArgumentException("Organizers can reply only to attendees with an active booking for this event");
            }

            return;
        }

        throw new IllegalArgumentException("Your account cannot send messages for this event");
    }

    private void validateAdminReply(User sender, User recipient, Event event) {
        if (event == null) {
            throw new IllegalArgumentException("Open an inbox message and click Reply before sending");
        }

        if (!event.getOrganizer().getId().equals(sender.getId())) {
            throw new IllegalArgumentException("Administrators can reply only about events they manage");
        }

        if (recipient.getRole() != Role.ATTENDEE) {
            throw new IllegalArgumentException("Administrators can reply only to attendees");
        }

        if (!bookingRepository.existsByAttendeeIdAndEventIdAndBookingStatusNot(
                recipient.getId(),
                event.getId(),
                BookingStatus.CANCELLED
        )) {
            throw new IllegalArgumentException("Administrators can reply only to attendees with an active booking for this event");
        }

        boolean hasIncomingMessage = messageRepository.existsBySenderIdAndRecipientIdAndEventIdAndRecipientDeletedFalse(
                recipient.getId(),
                sender.getId(),
                event.getId()
        );

        if (!hasIncomingMessage) {
            throw new IllegalArgumentException("Administrators can reply only after receiving a message for this event");
        }
    }

    public void sendSystemMessage(User sender, User recipient, Event event, String subject, String body) {
        Message message = Message.builder()
                .sender(sender)
                .recipient(recipient)
                .event(event)
                .subject(subject)
                .body(body)
                .sentAt(LocalDateTime.now())
                .senderDeleted(false)
                .recipientDeleted(false)
                .build();

        messageRepository.save(message);
    }

    public List<MessageResponse> getInbox(Long userId) {
        ensureUserExists(userId);
        return messageRepository.findByRecipientIdAndRecipientDeletedFalseOrderBySentAtDesc(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public List<MessageResponse> getSent(Long userId) {
        ensureUserExists(userId);
        return messageRepository.findBySenderIdAndSenderDeletedFalseOrderBySentAtDesc(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public long getUnreadCount(Long userId) {
        ensureUserExists(userId);
        return messageRepository.countByRecipientIdAndReadAtIsNullAndRecipientDeletedFalse(userId);
    }

    public MessageResponse markAsRead(Long messageId, Long userId) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found"));

        if (!message.getRecipient().getId().equals(userId)) {
            throw new IllegalArgumentException("Only the recipient can mark this message as read");
        }

        if (message.getReadAt() == null) {
            message.setReadAt(LocalDateTime.now());
        }

        return mapToResponse(messageRepository.save(message));
    }

    public void deleteMessage(Long messageId, Long userId) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found"));

        boolean changed = false;
        if (message.getSender().getId().equals(userId)) {
            message.setSenderDeleted(true);
            changed = true;
        }
        if (message.getRecipient().getId().equals(userId)) {
            message.setRecipientDeleted(true);
            changed = true;
        }

        if (!changed) {
            throw new IllegalArgumentException("You can delete only your own messages");
        }

        if (message.isSenderDeleted() && message.isRecipientDeleted()) {
            messageRepository.delete(message);
            return;
        }

        messageRepository.save(message);
    }

    private void ensureUserExists(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new IllegalArgumentException("User not found");
        }
    }

    private MessageResponse mapToResponse(Message message) {
        Event event = message.getEvent();

        return MessageResponse.builder()
                .id(message.getId())
                .senderId(message.getSender().getId())
                .senderUsername(message.getSender().getUsername())
                .recipientId(message.getRecipient().getId())
                .recipientUsername(message.getRecipient().getUsername())
                .eventId(event == null ? null : event.getId())
                .eventTitle(event == null ? null : event.getTitle())
                .subject(message.getSubject())
                .body(message.getBody())
                .sentAt(message.getSentAt())
                .readAt(message.getReadAt())
                .unread(message.getReadAt() == null)
                .build();
    }
}
