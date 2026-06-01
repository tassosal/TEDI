package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.BookingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    boolean existsByEventId(Long eventId);
    boolean existsByAttendeeIdAndEventIdAndBookingStatusNot(Long attendeeId, Long eventId, BookingStatus bookingStatus);

    @EntityGraph(attributePaths = {"attendee", "event", "event.organizer", "ticketType"})
    List<Booking> findByAttendeeId(Long attendeeId);

    @EntityGraph(attributePaths = {"attendee", "event", "event.organizer", "ticketType"})
    List<Booking> findByEventId(Long eventId);
}
