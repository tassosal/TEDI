package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.CreateMessageRequest;
import com.example.eventhub_api.dto.MessageResponse;
import com.example.eventhub_api.service.AuthenticatedUserService;
import com.example.eventhub_api.service.MessageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@Tag(name = "Messages", description = "Organizer-attendee messaging")
public class MessageController {

    private final MessageService messageService;
    private final AuthenticatedUserService authenticatedUserService;

    @PostMapping
    @Operation(summary = "Send message")
    public MessageResponse sendMessage(@Valid @RequestBody CreateMessageRequest request) {
        authenticatedUserService.requireSelfOrAdmin(request.getSenderId());
        return messageService.sendMessage(request);
    }

    @GetMapping("/inbox/{userId}")
    @Operation(summary = "Get inbox messages")
    public List<MessageResponse> getInbox(@PathVariable Long userId) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        return messageService.getInbox(userId);
    }

    @GetMapping("/sent/{userId}")
    @Operation(summary = "Get sent messages")
    public List<MessageResponse> getSent(@PathVariable Long userId) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        return messageService.getSent(userId);
    }

    @GetMapping("/unread-count/{userId}")
    @Operation(summary = "Get unread message count")
    public Map<String, Long> getUnreadCount(@PathVariable Long userId) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        return Map.of("count", messageService.getUnreadCount(userId));
    }

    @PutMapping("/{messageId}/read")
    @Operation(summary = "Mark message as read")
    public MessageResponse markAsRead(@PathVariable Long messageId, @RequestParam Long userId) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        return messageService.markAsRead(messageId, userId);
    }

    @DeleteMapping("/{messageId}")
    @Operation(summary = "Delete message from current user's mailbox")
    public Map<String, String> deleteMessage(@PathVariable Long messageId, @RequestParam Long userId) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        messageService.deleteMessage(messageId, userId);
        return Map.of("message", "Message deleted");
    }
}
