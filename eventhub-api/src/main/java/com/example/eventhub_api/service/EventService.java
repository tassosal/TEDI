package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.CreateEventRequest;
import com.example.eventhub_api.dto.CreateTicketTypeRequest;
import com.example.eventhub_api.dto.UpdateEventRequest;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.TicketType;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.BookingStatus;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final MessageService messageService;

    public Event createEvent(CreateEventRequest request) {
        User organizer = userRepository.findById(request.getOrganizerId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        if (organizer.getRole() != Role.ORGANIZER && organizer.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("User is not allowed to create events");
        }

        int totalTickets = request.getTicketTypes()
                .stream()
                .mapToInt(CreateTicketTypeRequest::getQuantity)
                .sum();

        if (totalTickets > request.getCapacity()) {
            throw new IllegalArgumentException("Sum of ticket quantities exceeds event capacity");
        }

        Event event = Event.builder()
                .title(request.getTitle())
                .category(request.getCategory())
                .eventType(request.getEventType())
                .venue(request.getVenue())
                .address(request.getAddress())
                .city(request.getCity())
                .country(request.getCountry())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .startDateTime(request.getStartDateTime())
                .endDateTime(request.getEndDateTime())
                .capacity(request.getCapacity())
                .description(request.getDescription())
                .status(EventStatus.DRAFT)
                .organizer(organizer)
                .build();

        request.getTicketTypes().forEach(ticketRequest -> {
            TicketType ticketType = TicketType.builder()
                    .name(ticketRequest.getName())
                    .price(ticketRequest.getPrice())
                    .quantity(ticketRequest.getQuantity())
                    .available(ticketRequest.getQuantity())
                    .event(event)
                    .build();
            event.getTicketTypes().add(ticketType);
        });

        return eventRepository.save(event);
    }

    public Event updateEvent(Long id, UpdateEventRequest request) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        if (event.getStatus() == EventStatus.CANCELLED || event.getStatus() == EventStatus.COMPLETED) {
            throw new IllegalArgumentException("Cannot update a cancelled or completed event");
        }

        int totalTickets = request.getTicketTypes()
                .stream()
                .mapToInt(CreateTicketTypeRequest::getQuantity)
                .sum();

        if (totalTickets > request.getCapacity()) {
            throw new IllegalArgumentException("Sum of ticket quantities exceeds event capacity");
        }

        boolean hasBookings = bookingRepository.existsByEventId(id);

        if (hasBookings) {
            int currentReserved = event.getTicketTypes()
                    .stream()
                    .mapToInt(tt -> tt.getQuantity() - tt.getAvailable())
                    .sum();

            if (request.getCapacity() < currentReserved) {
                throw new IllegalArgumentException("Capacity cannot be lower than already reserved tickets");
            }

            int newTotalTickets = request.getTicketTypes()
                    .stream()
                    .mapToInt(CreateTicketTypeRequest::getQuantity)
                    .sum();

            if (newTotalTickets < currentReserved) {
                throw new IllegalArgumentException("Ticket quantities cannot be lower than already reserved tickets");
            }
        }

        event.setTitle(request.getTitle());
        event.setCategory(request.getCategory());
        event.setEventType(request.getEventType());
        event.setVenue(request.getVenue());
        event.setAddress(request.getAddress());
        event.setCity(request.getCity());
        event.setCountry(request.getCountry());
        event.setLatitude(request.getLatitude());
        event.setLongitude(request.getLongitude());
        event.setStartDateTime(request.getStartDateTime());
        event.setEndDateTime(request.getEndDateTime());
        event.setCapacity(request.getCapacity());
        event.setDescription(request.getDescription());

        if (hasBookings) {
            return eventRepository.save(event);
        }

        event.getTicketTypes().clear();

        request.getTicketTypes().forEach(ticketRequest -> {
            TicketType ticketType = TicketType.builder()
                    .name(ticketRequest.getName())
                    .price(ticketRequest.getPrice())
                    .quantity(ticketRequest.getQuantity())
                    .available(ticketRequest.getQuantity())
                    .event(event)
                    .build();
            event.getTicketTypes().add(ticketType);
        });

        return eventRepository.save(event);
    }

    public Event publishEvent(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new IllegalArgumentException("Cannot publish a cancelled event");
        }

        event.setStatus(EventStatus.PUBLISHED);
        return eventRepository.save(event);
    }

    public Event cancelEvent(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new IllegalArgumentException("Event is already cancelled");
        }

        if (event.getStatus() == EventStatus.COMPLETED) {
            throw new IllegalArgumentException("Completed event cannot be cancelled");
        }

        event.setStatus(EventStatus.CANCELLED);
        Event savedEvent = eventRepository.save(event);
        notifyBookedAttendeesAboutCancellation(savedEvent);
        return savedEvent;
    }

    public void deleteEvent(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        boolean hasBookings = bookingRepository.existsByEventId(id);

        if (event.getStatus() == EventStatus.PUBLISHED && hasBookings) {
            throw new IllegalArgumentException("Published event with bookings cannot be deleted");
        }

        if (event.getStatus() != EventStatus.DRAFT && hasBookings) {
            throw new IllegalArgumentException("Cannot delete a non-draft event that already has bookings");
        }

        eventRepository.delete(event);
    }

    public List<Event> searchByTitle(String title) {
        return eventRepository.findByTitleContainingIgnoreCase(title);
    }

    public List<Event> filterEvents(String city, String category, String status,
                                    LocalDateTime startFrom, LocalDateTime startTo) {

        EventStatus eventStatus = null;
        if (status != null && !status.isBlank()) {
            eventStatus = EventStatus.valueOf(status.toUpperCase());
        }

        if (startFrom != null && startTo != null) {
            if (eventStatus != null) {
                return eventRepository.findByStatusAndStartDateTimeBetween(eventStatus, startFrom, startTo);
            }
            return eventRepository.findByStartDateTimeBetween(startFrom, startTo);
        }

        if (city != null && !city.isBlank() && category != null && !category.isBlank() && eventStatus != null) {
            return eventRepository.findByCityIgnoreCaseAndCategoryIgnoreCaseAndStatus(city, category, eventStatus);
        }

        if (city != null && !city.isBlank() && category != null && !category.isBlank()) {
            return eventRepository.findByCityIgnoreCaseAndCategoryIgnoreCase(city, category);
        }

        if (city != null && !city.isBlank() && eventStatus != null) {
            return eventRepository.findByCityIgnoreCaseAndStatus(city, eventStatus);
        }

        if (category != null && !category.isBlank() && eventStatus != null) {
            return eventRepository.findByCategoryIgnoreCaseAndStatus(category, eventStatus);
        }

        if (city != null && !city.isBlank()) {
            return eventRepository.findByCityIgnoreCase(city);
        }

        if (category != null && !category.isBlank()) {
            return eventRepository.findByCategoryIgnoreCase(category);
        }

        if (eventStatus != null) {
            return eventRepository.findByStatus(eventStatus);
        }

        return eventRepository.findAll();
    }

    private void notifyBookedAttendeesAboutCancellation(Event event) {
        LinkedHashMap<Long, User> attendeesById = new LinkedHashMap<>();

        for (Booking booking : bookingRepository.findByEventId(event.getId())) {
            User attendee = booking.getAttendee();
            if (booking.getBookingStatus() == BookingStatus.CONFIRMED
                    && !attendee.getId().equals(event.getOrganizer().getId())) {
                attendeesById.putIfAbsent(attendee.getId(), attendee);
            }
        }

        for (User attendee : attendeesById.values()) {
            messageService.sendSystemMessage(
                    event.getOrganizer(),
                    attendee,
                    event,
                    "Event cancelled: " + event.getTitle(),
                    "The organizer has cancelled \"" + event.getTitle() + "\". Your booking remains stored for history, but no new reservations are available for this event."
            );
        }
    }
}
