package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.CreateEventRequest;
import com.example.eventhub_api.dto.UpdateEventRequest;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.service.AuthenticatedUserService;
import com.example.eventhub_api.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
@Tag(name = "Events", description = "Event management and public event browsing")
public class EventController {

    private final EventService eventService;
    private final EventRepository eventRepository;
    private final AuthenticatedUserService authenticatedUserService;

    @PostMapping
    @Operation(summary = "Create event")
    public Event createEvent(@Valid @RequestBody CreateEventRequest request) {
        return eventService.createEvent(request, authenticatedUserService.currentUser());
    }

    @GetMapping
    @Operation(summary = "Get all events")
    public List<Event> getAllEvents() {
        return eventService.getVisibleEvents(currentUserOrNull());
    }

    @GetMapping("/published")
    @Operation(summary = "Get published events")
    public List<Event> getPublishedEvents() {
        return eventRepository.findByStatus(EventStatus.PUBLISHED);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get event by id")
    public Event getEventById(@PathVariable Long id) {
        return eventService.getVisibleEvent(id, currentUserOrNull());
    }

    @GetMapping("/search")
    @Operation(summary = "Search events by title")
    public List<Event> searchByTitle(@RequestParam String title) {
        return eventService.searchByTitle(title, currentUserOrNull());
    }

    @GetMapping("/filter")
    @Operation(summary = "Filter events by text, category, date, ticket price, location, and status")
    public List<Event> filterEvents(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTo,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice
    ) {
        String locationFilter = location != null ? location : city;
        return eventService.searchEvents(
                query,
                category,
                locationFilter,
                status,
                startFrom,
                startTo,
                minPrice,
                maxPrice,
                currentUserOrNull()
        );
    }

    @GetMapping("/filter/page")
    @Operation(summary = "Filter events with server-side pagination")
    public Page<Event> filterEventsPage(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTo,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size
    ) {
        String locationFilter = location != null ? location : city;
        int safePage = Math.max(0, page);
        int safeSize = Math.min(50, Math.max(1, size));

        return eventService.searchEventsPage(
                query,
                category,
                locationFilter,
                status,
                startFrom,
                startTo,
                minPrice,
                maxPrice,
                PageRequest.of(safePage, safeSize, Sort.by("startDateTime").ascending()),
                currentUserOrNull()
        );
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update event")
    public Event updateEvent(@PathVariable Long id, @Valid @RequestBody UpdateEventRequest request) {
        return eventService.updateEvent(id, request, authenticatedUserService.currentUser());
    }

    @PutMapping("/{id}/publish")
    @Operation(summary = "Publish event")
    public Event publishEvent(@PathVariable Long id) {
        return eventService.publishEvent(id, authenticatedUserService.currentUser());
    }

    @PutMapping("/{id}/cancel")
    @Operation(summary = "Cancel event")
    public Event cancelEvent(@PathVariable Long id) {
        return eventService.cancelEvent(id, authenticatedUserService.currentUser());
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete event")
    public String deleteEvent(@PathVariable Long id) {
        eventService.deleteEvent(id, authenticatedUserService.currentUser());
        return "Event deleted successfully";
    }

    private User currentUserOrNull() {
        return authenticatedUserService.currentUserOptional().orElse(null);
    }
}
