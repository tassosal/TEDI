package com.example.eventhub_api.config;

import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.BookingStatus;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.EventVisit;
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
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;
    private final EventVisitRepository eventVisitRepository;
    private final MessageRepository messageRepository;
    private final TicketTypeRepository ticketTypeRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        User admin = ensureUser("admin", "admin123", "System", "Admin",
                "admin@eventhub.local", Role.ADMIN, UserStatus.APPROVED,
                "+302100000000", "1 Admin Way", "Athens", "Greece", 37.9838, 23.7275, "000000000");

        if (userRepository.existsByUsername("demo-organizer")) {
            return;
        }

        User organizer = ensureUser("demo-organizer", "123456", "Demi", "Organizer",
                "organizer@eventhub.local", Role.ORGANIZER, UserStatus.APPROVED,
                "+302101111111", "25 Panepistimiou", "Athens", "Greece", 37.9804, 23.7320, "123456789");
        User secondOrganizer = ensureUser("city-events", "123456", "City", "Events",
                "city-events@eventhub.local", Role.ORGANIZER, UserStatus.APPROVED,
                "+302102222222", "10 Tsimiski", "Thessaloniki", "Greece", 40.6401, 22.9444, "234567890");
        User attendee = ensureUser("demo-attendee", "123456", "Alex", "Attendee",
                "attendee@eventhub.local", Role.ATTENDEE, UserStatus.APPROVED,
                "+302103333333", "4 Stadiou", "Athens", "Greece", 37.9761, 23.7346, "345678901");
        User maria = ensureUser("maria21", "123456", "Maria", "Papadaki",
                "maria21@eventhub.local", Role.ATTENDEE, UserStatus.APPROVED,
                "+302104444444", "8 Ermou", "Athens", "Greece", 37.9755, 23.7286, "456789012");
        ensureUser("pending-organizer", "123456", "Pending", "Organizer",
                "pending-organizer@eventhub.local", Role.ORGANIZER, UserStatus.PENDING,
                "+302105555555", "15 Demo Street", "Patras", "Greece", 38.2466, 21.7346, "567890123");

        Event jazz = saveEvent("Athens Jazz Night", "Music", "Concert", "Gazarte",
                "34 Voutadon", "Athens", "Greece", 37.9786, 23.7138,
                LocalDateTime.now().plusDays(12).withHour(21).withMinute(0),
                LocalDateTime.now().plusDays(12).withHour(23).withMinute(30),
                220, EventStatus.PUBLISHED,
                "Live jazz session with Greek and international musicians.",
                "https://images.unsplash.com/photo-1511192336575-5a79af67a629\nhttps://images.unsplash.com/photo-1506157786151-b8491531f063",
                organizer,
                ticket("General", "18.00", 160),
                ticket("Student", "12.00", 60));
        Event tech = saveEvent("TEDI Web Tech Summit", "Technology", "Conference", "Technopolis",
                "100 Pireos", "Athens", "Greece", 37.9784, 23.7135,
                LocalDateTime.now().plusDays(20).withHour(10).withMinute(0),
                LocalDateTime.now().plusDays(20).withHour(18).withMinute(0),
                300, EventStatus.PUBLISHED,
                "Talks and workshops about REST APIs, React, Spring Boot and secure web apps.",
                "https://images.unsplash.com/photo-1519389950473-47ba0277781c\nhttps://images.unsplash.com/photo-1540575467063-178a50c2df87",
                organizer,
                ticket("Standard", "25.00", 240),
                ticket("Workshop", "40.00", 60));
        Event finalEvent = saveEvent("UCL Final Screening", "Sports", "Screening", "Athens Open Air Arena",
                "Leoforos Alexandras 160", "Athens", "Greece", 37.9875, 23.7550,
                LocalDateTime.now().plusDays(8).withHour(20).withMinute(30),
                LocalDateTime.now().plusDays(8).withHour(23).withMinute(45),
                500, EventStatus.PUBLISHED,
                "Outdoor football final screening with reserved seats and food stalls.",
                "https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d",
                secondOrganizer,
                ticket("Seat", "10.00", 420),
                ticket("VIP Table", "35.00", 80));
        Event theatre = saveEvent("Modern Theatre Evening", "Theatre", "Performance", "Onassis Stegi",
                "107 Syggrou", "Athens", "Greece", 37.9578, 23.7195,
                LocalDateTime.now().plusDays(16).withHour(20).withMinute(0),
                LocalDateTime.now().plusDays(16).withHour(22).withMinute(0),
                180, EventStatus.PUBLISHED,
                "Contemporary theatre performance with post-show discussion.",
                "https://images.unsplash.com/photo-1503095396549-807759245b35",
                organizer,
                ticket("Balcony", "14.00", 80),
                ticket("Main", "22.00", 100));
        saveEvent("Organizer Draft Workshop", "Education", "Workshop", "Demo Lab",
                "2 Learning Road", "Athens", "Greece", 37.9810, 23.7300,
                LocalDateTime.now().plusDays(30).withHour(17).withMinute(0),
                LocalDateTime.now().plusDays(30).withHour(20).withMinute(0),
                40, EventStatus.DRAFT,
                "Draft event used to demonstrate organizer-only management.",
                "",
                organizer,
                ticket("Seat", "0.00", 40));
        saveEvent("Cancelled Food Festival", "Food", "Festival", "Old Port",
                "Port Avenue", "Thessaloniki", "Greece", 40.6330, 22.9380,
                LocalDateTime.now().plusDays(4).withHour(18).withMinute(0),
                LocalDateTime.now().plusDays(4).withHour(23).withMinute(0),
                250, EventStatus.CANCELLED,
                "Cancelled demo event used to show status handling and historical records.",
                "",
                secondOrganizer,
                ticket("Entry", "8.00", 250));

        createBooking(attendee, jazz, "General", 2);
        createBooking(attendee, tech, "Standard", 1);
        createBooking(maria, finalEvent, "Seat", 3);
        createBooking(maria, theatre, "Main", 1);

        recordVisit(attendee, jazz);
        recordVisit(attendee, theatre);
        recordVisit(maria, finalEvent);
        recordVisit(maria, tech);
        recordVisit(admin, tech);

        saveMessage(attendee, organizer, jazz, "Question about arrival time",
                "Hello, can attendees enter the venue before 20:30?", false);
        saveMessage(organizer, attendee, jazz, "Re: Question about arrival time",
                "Yes, doors open at 20:00. Your booking remains confirmed.", true);
        saveMessage(secondOrganizer, maria, finalEvent, "Booking confirmation",
                "Your seats for the screening are confirmed. Please arrive early.", false);
    }

    private User ensureUser(String username, String password, String firstName, String lastName,
                            String email, Role role, UserStatus status, String phone,
                            String address, String city, String country, Double latitude,
                            Double longitude, String afm) {
        return userRepository.findByUsername(username).orElseGet(() -> userRepository.save(User.builder()
                .username(username)
                .password(passwordEncoder.encode(password))
                .firstName(firstName)
                .lastName(lastName)
                .email(email)
                .phone(phone)
                .address(address)
                .city(city)
                .country(country)
                .latitude(latitude)
                .longitude(longitude)
                .afm(afm)
                .role(role)
                .status(status)
                .build()));
    }

    private Event saveEvent(String title, String category, String eventType, String venue,
                            String address, String city, String country, Double latitude,
                            Double longitude, LocalDateTime start, LocalDateTime end,
                            int capacity, EventStatus status, String description,
                            String mediaPhotos, User organizer, TicketType... ticketTypes) {
        Event event = Event.builder()
                .title(title)
                .category(category)
                .eventType(eventType)
                .venue(venue)
                .address(address)
                .city(city)
                .country(country)
                .latitude(latitude)
                .longitude(longitude)
                .startDateTime(start)
                .endDateTime(end)
                .capacity(capacity)
                .status(status)
                .description(description)
                .mediaPhotos(mediaPhotos)
                .organizer(organizer)
                .build();

        List.of(ticketTypes).forEach(ticketType -> {
            ticketType.setEvent(event);
            event.getTicketTypes().add(ticketType);
        });

        return eventRepository.save(event);
    }

    private TicketType ticket(String name, String price, int quantity) {
        return TicketType.builder()
                .name(name)
                .price(new BigDecimal(price))
                .quantity(quantity)
                .available(quantity)
                .build();
    }

    private void createBooking(User attendee, Event event, String ticketName, int tickets) {
        TicketType ticketType = event.getTicketTypes().stream()
                .filter(ticket -> ticket.getName().equals(ticketName))
                .findFirst()
                .orElseThrow();
        ticketType.setAvailable(ticketType.getAvailable() - tickets);
        ticketTypeRepository.save(ticketType);

        bookingRepository.save(Booking.builder()
                .attendee(attendee)
                .event(event)
                .ticketType(ticketType)
                .numberOfTickets(tickets)
                .totalCost(ticketType.getPrice().multiply(BigDecimal.valueOf(tickets)))
                .bookingTime(LocalDateTime.now().minusDays(2))
                .bookingStatus(BookingStatus.CONFIRMED)
                .build());
    }

    private void recordVisit(User user, Event event) {
        eventVisitRepository.save(EventVisit.builder()
                .user(user)
                .event(event)
                .visitedAt(LocalDateTime.now().minusHours(6))
                .build());
    }

    private void saveMessage(User sender, User recipient, Event event, String subject, String body, boolean read) {
        messageRepository.save(Message.builder()
                .sender(sender)
                .recipient(recipient)
                .event(event)
                .subject(subject)
                .body(body)
                .sentAt(LocalDateTime.now().minusHours(read ? 5 : 1))
                .readAt(read ? LocalDateTime.now().minusHours(4) : null)
                .senderDeleted(false)
                .recipientDeleted(false)
                .build());
    }
}
