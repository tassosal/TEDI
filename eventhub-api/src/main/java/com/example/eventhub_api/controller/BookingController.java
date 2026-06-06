package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.CreateBookingRequest;
import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.service.AuthenticatedUserService;
import com.example.eventhub_api.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings", description = "Booking creation, viewing, and cancellation")
public class BookingController {

    private final BookingService bookingService;
    private final AuthenticatedUserService authenticatedUserService;

    @PostMapping
    @Operation(summary = "Create booking")
    public Booking createBooking(@Valid @RequestBody CreateBookingRequest request) {
        authenticatedUserService.requireSelfOrAdmin(request.getAttendeeId());
        return bookingService.createBooking(request);
    }

    @GetMapping("/my/{attendeeId}")
    @Operation(summary = "Get bookings by attendee")
    public List<Booking> getMyBookings(@PathVariable Long attendeeId) {
        authenticatedUserService.requireSelfOrAdmin(attendeeId);
        return bookingService.getBookingsByAttendee(attendeeId);
    }

    @GetMapping("/event/{eventId}")
    @Operation(summary = "Get bookings by event")
    public List<Booking> getBookingsByEvent(@PathVariable Long eventId) {
        return bookingService.getBookingsByEvent(eventId);
    }

    @PutMapping("/{bookingId}/cancel")
    @Operation(summary = "Cancel booking")
    public Booking cancelBooking(@PathVariable Long bookingId) {
        return bookingService.cancelBooking(bookingId);
    }
}
