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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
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
        return createEvent(request, null);
    }

    public Event createEvent(CreateEventRequest request, User actor) {
        User organizer = userRepository.findById(request.getOrganizerId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        if (organizer.getRole() != Role.ORGANIZER && organizer.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("User is not allowed to create events");
        }

        if (actor != null && actor.getRole() != Role.ADMIN && !actor.getId().equals(organizer.getId())) {
            throw new IllegalArgumentException("You can create events only for your own organizer account");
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
                .mediaPhotos(serializeMedia(request.getMedia()))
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
        return updateEvent(id, request, null);
    }

    public Event updateEvent(Long id, UpdateEventRequest request, User actor) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        ensureCanManageEvent(event, actor);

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
        event.setMediaPhotos(serializeMedia(request.getMedia()));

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
        return publishEvent(id, null);
    }

    public Event publishEvent(Long id, User actor) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        ensureCanManageEvent(event, actor);

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new IllegalArgumentException("Cannot publish a cancelled event");
        }

        event.setStatus(EventStatus.PUBLISHED);
        return eventRepository.save(event);
    }

    public Event cancelEvent(Long id) {
        return cancelEvent(id, null);
    }

    public Event cancelEvent(Long id, User actor) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        ensureCanManageEvent(event, actor);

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
        deleteEvent(id, null);
    }

    public void deleteEvent(Long id, User actor) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        ensureCanManageEvent(event, actor);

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

    public List<Event> searchByTitle(String title, User actor) {
        return eventRepository.findByTitleContainingIgnoreCase(title)
                .stream()
                .filter(event -> canViewEvent(event, actor))
                .toList();
    }

    public List<Event> getVisibleEvents(User actor) {
        if (actor != null && actor.getRole() == Role.ADMIN) {
            return eventRepository.findAll();
        }

        if (actor != null && actor.getRole() == Role.ORGANIZER) {
            return eventRepository.findAll()
                    .stream()
                    .filter(event -> event.getStatus() == EventStatus.PUBLISHED
                            || event.getOrganizer().getId().equals(actor.getId()))
                    .toList();
        }

        return eventRepository.findByStatus(EventStatus.PUBLISHED);
    }

    public Event getVisibleEvent(Long id, User actor) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        if (!canViewEvent(event, actor)) {
            throw new IllegalArgumentException("Event not found");
        }

        return event;
    }

    public List<Event> searchEvents(String query, String category, String location, String status,
                                    LocalDateTime startFrom, LocalDateTime startTo,
                                    BigDecimal minPrice, BigDecimal maxPrice) {
        return searchEvents(query, category, location, status, startFrom, startTo, minPrice, maxPrice, null);
    }

    public List<Event> searchEvents(String query, String category, String location, String status,
                                    LocalDateTime startFrom, LocalDateTime startTo,
                                    BigDecimal minPrice, BigDecimal maxPrice,
                                    User actor) {
        EventStatus eventStatus = parseStatus(status);
        eventStatus = restrictStatusForViewer(eventStatus, actor);

        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException("Minimum ticket price cannot be greater than maximum ticket price");
        }

        return eventRepository.searchEvents(
                blankToNull(query),
                blankToNull(category),
                blankToNull(location),
                eventStatus,
                startFrom,
                startTo,
                minPrice,
                maxPrice
        );
    }

    public Page<Event> searchEventsPage(String query, String category, String location, String status,
                                        LocalDateTime startFrom, LocalDateTime startTo,
                                        BigDecimal minPrice, BigDecimal maxPrice,
                                        Pageable pageable) {
        return searchEventsPage(query, category, location, status, startFrom, startTo, minPrice, maxPrice, pageable, null);
    }

    public Page<Event> searchEventsPage(String query, String category, String location, String status,
                                        LocalDateTime startFrom, LocalDateTime startTo,
                                        BigDecimal minPrice, BigDecimal maxPrice,
                                        Pageable pageable,
                                        User actor) {
        EventStatus eventStatus = parseStatus(status);
        eventStatus = restrictStatusForViewer(eventStatus, actor);

        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException("Minimum ticket price cannot be greater than maximum ticket price");
        }

        return eventRepository.searchEventsPage(
                blankToNull(query),
                blankToNull(category),
                blankToNull(location),
                eventStatus,
                startFrom,
                startTo,
                minPrice,
                maxPrice,
                pageable
        );
    }

    public List<Event> filterEvents(String city, String category, String status,
                                    LocalDateTime startFrom, LocalDateTime startTo) {

        EventStatus eventStatus = parseStatus(status);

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

    private EventStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }

        return EventStatus.valueOf(status.toUpperCase());
    }

    private EventStatus restrictStatusForViewer(EventStatus requestedStatus, User actor) {
        if (actor != null && (actor.getRole() == Role.ADMIN || actor.getRole() == Role.ORGANIZER)) {
            return requestedStatus;
        }

        return EventStatus.PUBLISHED;
    }

    private boolean canViewEvent(Event event, User actor) {
        if (event.getStatus() == EventStatus.PUBLISHED) {
            return true;
        }

        if (actor == null) {
            return false;
        }

        if (actor.getRole() == Role.ADMIN) {
            return true;
        }

        return actor.getRole() == Role.ORGANIZER
                && event.getOrganizer().getId().equals(actor.getId());
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private String serializeMedia(List<String> media) {
        if (media == null) {
            return "";
        }

        return media.stream()
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .distinct()
                .reduce((left, right) -> left + "\n" + right)
                .orElse("");
    }

    private void ensureCanManageEvent(Event event, User actor) {
        if (actor == null || actor.getRole() == Role.ADMIN) {
            return;
        }

        if (!event.getOrganizer().getId().equals(actor.getId())) {
            throw new IllegalArgumentException("You can manage only events you organize");
        }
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
