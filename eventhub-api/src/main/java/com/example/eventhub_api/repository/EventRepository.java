package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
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

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    @Query("""
            select distinct e
            from Event e
            left join e.ticketTypes tt
            where (:status is null or e.status = :status)
              and (:category is null or lower(e.category) like lower(concat('%', :category, '%')))
              and (:query is null
                   or lower(e.title) like lower(concat('%', :query, '%'))
                   or lower(e.description) like lower(concat('%', :query, '%')))
              and (:location is null
                   or lower(e.venue) like lower(concat('%', :location, '%'))
                   or lower(e.address) like lower(concat('%', :location, '%'))
                   or lower(e.city) like lower(concat('%', :location, '%'))
                   or lower(e.country) like lower(concat('%', :location, '%')))
              and (:startFrom is null or e.startDateTime >= :startFrom)
              and (:startTo is null or e.startDateTime <= :startTo)
              and (:minPrice is null or tt.price >= :minPrice)
              and (:maxPrice is null or tt.price <= :maxPrice)
            """)
    List<Event> searchEvents(@Param("query") String query,
                             @Param("category") String category,
                             @Param("location") String location,
                             @Param("status") EventStatus status,
                             @Param("startFrom") LocalDateTime startFrom,
                             @Param("startTo") LocalDateTime startTo,
                             @Param("minPrice") BigDecimal minPrice,
                             @Param("maxPrice") BigDecimal maxPrice);

    @EntityGraph(attributePaths = {"organizer", "ticketTypes"})
    @Query(value = """
            select distinct e
            from Event e
            left join e.ticketTypes tt
            where (:status is null or e.status = :status)
              and (:category is null or lower(e.category) like lower(concat('%', :category, '%')))
              and (:query is null
                   or lower(e.title) like lower(concat('%', :query, '%'))
                   or lower(e.description) like lower(concat('%', :query, '%')))
              and (:location is null
                   or lower(e.venue) like lower(concat('%', :location, '%'))
                   or lower(e.address) like lower(concat('%', :location, '%'))
                   or lower(e.city) like lower(concat('%', :location, '%'))
                   or lower(e.country) like lower(concat('%', :location, '%')))
              and (:startFrom is null or e.startDateTime >= :startFrom)
              and (:startTo is null or e.startDateTime <= :startTo)
              and (:minPrice is null or tt.price >= :minPrice)
              and (:maxPrice is null or tt.price <= :maxPrice)
            """,
            countQuery = """
            select count(distinct e)
            from Event e
            left join e.ticketTypes tt
            where (:status is null or e.status = :status)
              and (:category is null or lower(e.category) like lower(concat('%', :category, '%')))
              and (:query is null
                   or lower(e.title) like lower(concat('%', :query, '%'))
                   or lower(e.description) like lower(concat('%', :query, '%')))
              and (:location is null
                   or lower(e.venue) like lower(concat('%', :location, '%'))
                   or lower(e.address) like lower(concat('%', :location, '%'))
                   or lower(e.city) like lower(concat('%', :location, '%'))
                   or lower(e.country) like lower(concat('%', :location, '%')))
              and (:startFrom is null or e.startDateTime >= :startFrom)
              and (:startTo is null or e.startDateTime <= :startTo)
              and (:minPrice is null or tt.price >= :minPrice)
              and (:maxPrice is null or tt.price <= :maxPrice)
            """)
    Page<Event> searchEventsPage(@Param("query") String query,
                                 @Param("category") String category,
                                 @Param("location") String location,
                                 @Param("status") EventStatus status,
                                 @Param("startFrom") LocalDateTime startFrom,
                                 @Param("startTo") LocalDateTime startTo,
                                 @Param("minPrice") BigDecimal minPrice,
                                 @Param("maxPrice") BigDecimal maxPrice,
                                 Pageable pageable);
}
