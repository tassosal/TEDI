package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.EventVisit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventVisitRepository extends JpaRepository<EventVisit, Long> {

    @EntityGraph(attributePaths = {"user", "event", "event.organizer", "event.ticketTypes"})
    List<EventVisit> findByUserId(Long userId);

    long countByEventId(Long eventId);
}
