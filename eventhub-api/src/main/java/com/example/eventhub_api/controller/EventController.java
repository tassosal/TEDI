package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.CreateEventRequest;
import com.example.eventhub_api.dto.UpdateEventRequest;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
@Tag(name = "Events", description = "Event management and public event browsing")
public class EventController {

    private final EventService eventService;
    private final EventRepository eventRepository;

    @PostMapping
    @Operation(summary = "Create event")
    public Event createEvent(@Valid @RequestBody CreateEventRequest request) {
        return eventService.createEvent(request);
    }

    @GetMapping
    @Operation(summary = "Get all events")
    public List<Event> getAllEvents() {
        return eventRepository.findAll();
    }

    @GetMapping("/published")
    @Operation(summary = "Get published events")
    public List<Event> getPublishedEvents() {
        return eventRepository.findByStatus(EventStatus.PUBLISHED);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get event by id")
    public Event getEventById(@PathVariable Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));
    }

    @GetMapping("/search")
    @Operation(summary = "Search events by title")
    public List<Event> searchByTitle(@RequestParam String title) {
        return eventService.searchByTitle(title);
    }

    @GetMapping("/filter")
    @Operation(summary = "Filter events")
    public List<Event> filterEvents(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTo
    ) {
        return eventService.filterEvents(city, category, status, startFrom, startTo);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update event")
    public Event updateEvent(@PathVariable Long id, @Valid @RequestBody UpdateEventRequest request) {
        return eventService.updateEvent(id, request);
    }

    @PutMapping("/{id}/publish")
    @Operation(summary = "Publish event")
    public Event publishEvent(@PathVariable Long id) {
        return eventService.publishEvent(id);
    }

    @PutMapping("/{id}/cancel")
    @Operation(summary = "Cancel event")
    public Event cancelEvent(@PathVariable Long id) {
        return eventService.cancelEvent(id);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete event")
    public String deleteEvent(@PathVariable Long id) {
        eventService.deleteEvent(id);
        return "Event deleted successfully";
    }
}