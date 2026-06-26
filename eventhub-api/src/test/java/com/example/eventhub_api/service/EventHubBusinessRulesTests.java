package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.CreateBookingRequest;
import com.example.eventhub_api.dto.CreateEventRequest;
import com.example.eventhub_api.dto.CreateMessageRequest;
import com.example.eventhub_api.dto.CreateTicketTypeRequest;
import com.example.eventhub_api.dto.RecommendationMetricsResponse;
import com.example.eventhub_api.dto.RecommendationResponse;
import com.example.eventhub_api.dto.RecordEventVisitRequest;
import com.example.eventhub_api.dto.UpdateEventRequest;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.Message;
import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.TicketType;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.model.UserStatus;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.repository.EventVisitRepository;
import com.example.eventhub_api.repository.MessageRepository;
import com.example.eventhub_api.repository.TicketTypeRepository;
import com.example.eventhub_api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class EventHubBusinessRulesTests {

    @Autowired
    private EventService eventService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private RecommendationService recommendationService;

    @Autowired
    private MessageService messageService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private TicketTypeRepository ticketTypeRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private EventVisitRepository eventVisitRepository;

    private User organizer;
    private User otherOrganizer;
    private User attendee;
    private User otherAttendee;
    private User admin;

    @BeforeEach
    void setUp() {
        bookingRepository.deleteAll();
        messageRepository.deleteAll();
        eventVisitRepository.deleteAll();
        ticketTypeRepository.deleteAll();
        eventRepository.deleteAll();
        userRepository.deleteAll();

        organizer = userRepository.save(user("organizer", Role.ORGANIZER));
        otherOrganizer = userRepository.save(user("other-organizer", Role.ORGANIZER));
        attendee = userRepository.save(user("attendee", Role.ATTENDEE));
        otherAttendee = userRepository.save(user("other-attendee", Role.ATTENDEE));
        admin = userRepository.save(user("admin", Role.ADMIN));
    }

    @Test
    void rejectsTicketQuantitiesAboveCapacity() {
        CreateEventRequest request = eventRequest("Too Small", organizer, "Music", 5, ticket("General", 10));

        assertThatThrownBy(() -> eventService.createEvent(request, organizer))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("exceeds event capacity");
    }

    @Test
    void preventsOversellingTickets() {
        Event event = publishedEvent("Small Room", organizer, "Music", 2, ticket("General", 2));
        TicketType ticketType = event.getTicketTypes().get(0);

        bookingService.createBooking(booking(attendee, event, ticketType, 2));

        assertThatThrownBy(() -> bookingService.createBooking(booking(attendee, event, ticketType, 1)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Not enough tickets");

        TicketType reloadedTicketType = ticketTypeRepository.findById(ticketType.getId()).orElseThrow();
        assertThat(reloadedTicketType.getAvailable()).isZero();
    }

    @Test
    void keepsConfirmedBookingsFinal() {
        Event event = publishedEvent("Final Seat", organizer, "Theatre", 5, ticket("General", 5));
        TicketType ticketType = event.getTicketTypes().get(0);

        Long bookingId = bookingService.createBooking(booking(attendee, event, ticketType, 1)).getId();

        assertThatThrownBy(() -> bookingService.cancelBooking(bookingId))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("final");
    }

    @Test
    void rejectsEventManagementByDifferentOrganizer() {
        Event event = eventService.createEvent(eventRequest("Owned Event", organizer, "Business", 20, ticket("General", 20)), organizer);

        assertThatThrownBy(() -> eventService.updateEvent(event.getId(), updateRequest(event), otherOrganizer))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("only events you organize");
    }

    @Test
    void returnsPagedSearchResults() {
        publishedEvent("Jazz Night", organizer, "Music", 20, ticket("General", 20));
        publishedEvent("Rock Night", organizer, "Music", 20, ticket("General", 20));
        publishedEvent("Tech Talk", organizer, "Technology", 20, ticket("General", 20));

        Page<Event> page = eventService.searchEventsPage(
                "night",
                "Music",
                null,
                "PUBLISHED",
                null,
                null,
                null,
                null,
                PageRequest.of(0, 1)
        );

        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getTotalPages()).isEqualTo(2);
        assertThat(page.getContent()).hasSize(1);
    }

    @Test
    void guestsCanSeeOnlyPublishedEvents() {
        Event draft = eventService.createEvent(eventRequest("Private Draft", organizer, "Music", 20, ticket("General", 20)), organizer);
        Event published = publishedEvent("Public Event", organizer, "Music", 20, ticket("General", 20));

        assertThat(eventService.getVisibleEvents(null)).extracting(Event::getId)
                .contains(published.getId())
                .doesNotContain(draft.getId());
        assertThatThrownBy(() -> eventService.getVisibleEvent(draft.getId(), null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Event not found");
    }

    @Test
    void recommendsFromVisitHistoryWhenUserHasNoBookings() {
        Event visitedMusic = publishedEvent("Visited Jazz", organizer, "Music", 20, ticket("General", 20));
        Event musicCandidate = publishedEvent("Recommended Concert", organizer, "Music", 20, ticket("General", 20));
        Event sportsCandidate = publishedEvent("Stadium Match", organizer, "Sports", 20, ticket("General", 20));

        recommendationService.recordVisit(visit(attendee, visitedMusic));

        List<RecommendationResponse> recommendations = recommendationService.recommend(attendee.getId(), 2);

        assertThat(recommendations).extracting(response -> response.getEvent().getId())
                .doesNotContain(visitedMusic.getId())
                .contains(musicCandidate.getId(), sportsCandidate.getId());
        assertThat(recommendations.get(0).getEvent().getId()).isEqualTo(musicCandidate.getId());
        assertThat(recommendations.get(0).getReason()).contains("Biased Matrix Factorization");
    }

    @Test
    void fallsBackToPopularEventsWhenUserHasNoHistory() {
        Event popular = publishedEvent("Popular Conference", organizer, "Technology", 30, ticket("General", 30));
        Event quiet = publishedEvent("Quiet Workshop", organizer, "Education", 30, ticket("General", 30));

        recommendationService.recordVisit(visit(otherAttendee, popular));
        bookingService.createBooking(booking(otherAttendee, popular, popular.getTicketTypes().get(0), 1));

        List<RecommendationResponse> recommendations = recommendationService.recommend(attendee.getId(), 2);

        assertThat(recommendations).extracting(response -> response.getEvent().getId())
                .contains(popular.getId(), quiet.getId());
        assertThat(recommendations.get(0).getEvent().getId()).isEqualTo(popular.getId());
        assertThat(recommendations.get(0).getReason()).contains("Popular published events");
    }

    @Test
    void evaluatesRecommendationModelWithHoldoutMetrics() {
        Event firstMusic = publishedEvent("First Music", organizer, "Music", 30, ticket("General", 30));
        Event secondMusic = publishedEvent("Second Music", organizer, "Music", 30, ticket("General", 30));
        Event firstTech = publishedEvent("First Tech", organizer, "Technology", 30, ticket("General", 30));
        Event secondTech = publishedEvent("Second Tech", organizer, "Technology", 30, ticket("General", 30));

        recommendationService.recordVisit(visit(attendee, firstMusic));
        bookingService.createBooking(booking(attendee, secondMusic, secondMusic.getTicketTypes().get(0), 1));
        recommendationService.recordVisit(visit(otherAttendee, firstTech));
        bookingService.createBooking(booking(otherAttendee, secondTech, secondTech.getTicketTypes().get(0), 1));

        RecommendationMetricsResponse metrics = recommendationService.evaluate(2);

        assertThat(metrics.getTotalInteractions()).isEqualTo(4);
        assertThat(metrics.getTrainInteractions()).isEqualTo(2);
        assertThat(metrics.getHoldoutInteractions()).isEqualTo(2);
        assertThat(metrics.getUsersEvaluated()).isEqualTo(2);
        assertThat(metrics.getRmse()).isGreaterThanOrEqualTo(0.0);
        assertThat(metrics.getPrecisionAtK()).isBetween(0.0, 1.0);
        assertThat(metrics.getRecallAtK()).isBetween(0.0, 1.0);
        assertThat(metrics.getMeanAveragePrecisionAtK()).isBetween(0.0, 1.0);
    }

    @Test
    void rejectsUnsolicitedAdminMessages() {
        Event event = publishedEvent("Admin Event", admin, "Technology", 10, ticket("General", 10));
        bookingService.createBooking(booking(attendee, event, event.getTicketTypes().get(0), 1));

        assertThatThrownBy(() -> messageService.sendMessage(message(admin, attendee, event)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("after receiving a message");
    }

    @Test
    void allowsAdminToReplyToIncomingEventMessage() {
        Event event = publishedEvent("Admin Event", admin, "Technology", 10, ticket("General", 10));
        bookingService.createBooking(booking(attendee, event, event.getTicketTypes().get(0), 1));
        messageRepository.save(Message.builder()
                .sender(attendee)
                .recipient(admin)
                .event(event)
                .subject("Question")
                .body("Can I enter earlier?")
                .sentAt(LocalDateTime.now().minusMinutes(5))
                .senderDeleted(false)
                .recipientDeleted(false)
                .build());

        assertThat(messageService.sendMessage(message(admin, attendee, event)).getRecipientId())
                .isEqualTo(attendee.getId());
    }

    private User user(String username, Role role) {
        return User.builder()
                .username(username)
                .password("encoded-password")
                .firstName(username)
                .lastName("User")
                .email(username + "@eventhub.test")
                .role(role)
                .status(UserStatus.APPROVED)
                .build();
    }

    private Event publishedEvent(String title, User organizer, String category, int capacity, CreateTicketTypeRequest ticket) {
        Event event = eventService.createEvent(eventRequest(title, organizer, category, capacity, ticket), organizer);
        return eventService.publishEvent(event.getId(), organizer);
    }

    private CreateEventRequest eventRequest(String title, User organizer, String category, int capacity, CreateTicketTypeRequest ticket) {
        CreateEventRequest request = new CreateEventRequest();
        request.setTitle(title);
        request.setCategory(category);
        request.setEventType("Concert");
        request.setVenue("Main Hall");
        request.setAddress("1 Test Street");
        request.setCity("Athens");
        request.setCountry("Greece");
        request.setStartDateTime(LocalDateTime.now().plusDays(10));
        request.setEndDateTime(LocalDateTime.now().plusDays(10).plusHours(2));
        request.setCapacity(capacity);
        request.setDescription(title + " description");
        request.setOrganizerId(organizer.getId());
        request.setTicketTypes(List.of(ticket));
        return request;
    }

    private CreateTicketTypeRequest ticket(String name, int quantity) {
        CreateTicketTypeRequest ticket = new CreateTicketTypeRequest();
        ticket.setName(name);
        ticket.setPrice(BigDecimal.valueOf(15));
        ticket.setQuantity(quantity);
        return ticket;
    }

    private CreateBookingRequest booking(User attendee, Event event, TicketType ticketType, int tickets) {
        CreateBookingRequest request = new CreateBookingRequest();
        request.setAttendeeId(attendee.getId());
        request.setEventId(event.getId());
        request.setTicketTypeId(ticketType.getId());
        request.setNumberOfTickets(tickets);
        return request;
    }

    private RecordEventVisitRequest visit(User user, Event event) {
        RecordEventVisitRequest request = new RecordEventVisitRequest();
        request.setUserId(user.getId());
        request.setEventId(event.getId());
        return request;
    }

    private CreateMessageRequest message(User sender, User recipient, Event event) {
        CreateMessageRequest request = new CreateMessageRequest();
        request.setSenderId(sender.getId());
        request.setRecipientId(recipient.getId());
        request.setEventId(event.getId());
        request.setSubject("Re: Question");
        request.setBody("Thanks for contacting us.");
        return request;
    }

    private UpdateEventRequest updateRequest(Event event) {
        UpdateEventRequest request = new UpdateEventRequest();
        BeanUtils.copyProperties(event, request);
        request.setTicketTypes(event.getTicketTypes().stream().map(ticketType -> {
            CreateTicketTypeRequest ticket = new CreateTicketTypeRequest();
            ticket.setName(ticketType.getName());
            ticket.setPrice(ticketType.getPrice());
            ticket.setQuantity(ticketType.getQuantity());
            return ticket;
        }).toList());
        return request;
    }
}
