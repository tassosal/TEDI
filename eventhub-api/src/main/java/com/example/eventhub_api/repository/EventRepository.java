package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long> {

    @Override
    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findAll();

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByStatus(EventStatus status);

    @Override
    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    Optional<Event> findById(Long id);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByTitleContainingIgnoreCase(String title);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCityIgnoreCase(String city);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCategoryIgnoreCase(String category);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCityIgnoreCaseAndCategoryIgnoreCase(String city, String category);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByStatusAndStartDateTimeBetween(EventStatus status, LocalDateTime startFrom, LocalDateTime startTo);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByStartDateTimeBetween(LocalDateTime startFrom, LocalDateTime startTo);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCityIgnoreCaseAndStatus(String city, EventStatus status);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCategoryIgnoreCaseAndStatus(String category, EventStatus status);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    List<Event> findByCityIgnoreCaseAndCategoryIgnoreCaseAndStatus(String city, String category, EventStatus status);
}