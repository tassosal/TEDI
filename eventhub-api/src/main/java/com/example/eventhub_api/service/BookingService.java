package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.CreateBookingRequest;
import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.BookingStatus;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.TicketType;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.repository.TicketTypeRepository;
import com.example.eventhub_api.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final TicketTypeRepository ticketTypeRepository;

    public Booking createBooking(CreateBookingRequest request) {
        User attendee = userRepository.findById(request.getAttendeeId())
                .orElseThrow(() -> new IllegalArgumentException("Attendee not found"));

        Event event = eventRepository.findById(request.getEventId())
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        TicketType ticketType = ticketTypeRepository.findById(request.getTicketTypeId())
                .orElseThrow(() -> new IllegalArgumentException("Ticket type not found"));

        if (!ticketType.getEvent().getId().equals(event.getId())) {
            throw new IllegalArgumentException("Ticket type does not belong to this event");
        }

        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new IllegalArgumentException("Bookings are allowed only for published events");
        }

        if (ticketType.getAvailable() < request.getNumberOfTickets()) {
            throw new IllegalArgumentException("Not enough tickets available");
        }

        ticketType.setAvailable(ticketType.getAvailable() - request.getNumberOfTickets());
        ticketTypeRepository.save(ticketType);

        BigDecimal totalCost = ticketType.getPrice()
                .multiply(BigDecimal.valueOf(request.getNumberOfTickets()));

        Booking booking = Booking.builder()
                .attendee(attendee)
                .event(event)
                .ticketType(ticketType)
                .numberOfTickets(request.getNumberOfTickets())
                .totalCost(totalCost)
                .bookingTime(LocalDateTime.now())
                .bookingStatus(BookingStatus.CONFIRMED)
                .build();

        return bookingRepository.save(booking);
    }

    public List<Booking> getBookingsByAttendee(Long attendeeId) {
        return bookingRepository.findByAttendeeId(attendeeId);
    }

    public List<Booking> getBookingsByEvent(Long eventId) {
        return bookingRepository.findByEventId(eventId);
    }

    public Booking cancelBooking(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalArgumentException("Booking is already cancelled");
        }

        TicketType ticketType = booking.getTicketType();
        ticketType.setAvailable(ticketType.getAvailable() + booking.getNumberOfTickets());
        ticketTypeRepository.save(ticketType);

        booking.setBookingStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }
}