package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.ExportBookingResponse;
import com.example.eventhub_api.dto.ExportEventResponse;
import com.example.eventhub_api.dto.ExportTicketTypeResponse;
import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EventExportService {

    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public List<ExportEventResponse> exportEventsJson() {
        return eventRepository.findAll()
                .stream()
                .map(this::mapEvent)
                .toList();
    }

    public String exportEventsXml() {
        StringBuilder xml = new StringBuilder();
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<Events>\n");

        for (Event event : eventRepository.findAll()) {
            appendEventXml(xml, event);
        }

        xml.append("</Events>\n");
        return xml.toString();
    }

    private ExportEventResponse mapEvent(Event event) {
        List<Booking> bookings = bookingRepository.findByEventId(event.getId());

        return ExportEventResponse.builder()
                .id(event.getId())
                .title(event.getTitle())
                .categories(splitCategories(event.getCategory()))
                .eventType(event.getEventType())
                .venue(event.getVenue())
                .address(event.getAddress())
                .city(event.getCity())
                .country(event.getCountry())
                .latitude(event.getLatitude())
                .longitude(event.getLongitude())
                .startDateTime(event.getStartDateTime())
                .endDateTime(event.getEndDateTime())
                .capacity(event.getCapacity())
                .ticketTypes(event.getTicketTypes().stream().map(ticketType ->
                        ExportTicketTypeResponse.builder()
                                .id(ticketType.getId())
                                .name(ticketType.getName())
                                .price(ticketType.getPrice())
                                .quantity(ticketType.getQuantity())
                                .available(ticketType.getAvailable())
                                .build()
                ).toList())
                .bookings(bookings.stream().map(this::mapBooking).toList())
                .organizerId(event.getOrganizer().getId())
                .organizerUsername(event.getOrganizer().getUsername())
                .status(event.getStatus().name())
                .description(event.getDescription())
                .media(splitMedia(event.getMediaPhotos()))
                .build();
    }

    private ExportBookingResponse mapBooking(Booking booking) {
        return ExportBookingResponse.builder()
                .id(booking.getId())
                .attendeeId(booking.getAttendee().getId())
                .attendeeUsername(booking.getAttendee().getUsername())
                .time(booking.getBookingTime())
                .ticketTypeId(booking.getTicketType().getId())
                .ticketTypeName(booking.getTicketType().getName())
                .numberOfTickets(booking.getNumberOfTickets())
                .totalCost(booking.getTotalCost())
                .bookingStatus(booking.getBookingStatus().name())
                .build();
    }

    private void appendEventXml(StringBuilder xml, Event event) {
        List<Booking> bookings = bookingRepository.findByEventId(event.getId());

        xml.append("  <Event EventID=\"EV").append(event.getId()).append("\">\n");
        appendElement(xml, "Title", event.getTitle(), 4);

        for (String category : splitCategories(event.getCategory())) {
            appendElement(xml, "Category", category, 4);
        }

        appendElement(xml, "EventType", event.getEventType(), 4);
        appendElement(xml, "Venue", event.getVenue(), 4);
        appendElement(xml, "Address", event.getAddress(), 4);
        appendElement(xml, "City", event.getCity(), 4);
        appendElement(xml, "Country", event.getCountry(), 4);

        if (event.getLatitude() != null && event.getLongitude() != null) {
            xml.append("    <GeoLocation Latitude=\"")
                    .append(escapeXml(event.getLatitude()))
                    .append("\" Longitude=\"")
                    .append(escapeXml(event.getLongitude()))
                    .append("\"/>\n");
        }

        appendElement(xml, "StartDateTime", event.getStartDateTime(), 4);
        appendElement(xml, "EndDateTime", event.getEndDateTime(), 4);
        appendElement(xml, "Capacity", event.getCapacity(), 4);

        xml.append("    <TicketTypes>\n");
        event.getTicketTypes().forEach(ticket -> {
            xml.append("      <TicketType TicketTypeID=\"T").append(ticket.getId()).append("\">\n");
            appendElement(xml, "Name", ticket.getName(), 8);
            appendElement(xml, "Price", ticket.getPrice(), 8);
            appendElement(xml, "Quantity", ticket.getQuantity(), 8);
            appendElement(xml, "Available", ticket.getAvailable(), 8);
            xml.append("      </TicketType>\n");
        });
        xml.append("    </TicketTypes>\n");

        xml.append("    <Bookings>\n");
        bookings.forEach(booking -> {
            xml.append("      <Booking BookingID=\"B").append(booking.getId()).append("\">\n");
            xml.append("        <Attendee UserID=\"")
                    .append(escapeXml(booking.getAttendee().getUsername()))
                    .append("\"/>\n");
            appendElement(xml, "Time", booking.getBookingTime(), 8);
            appendElement(xml, "TicketTypeRef", "T" + booking.getTicketType().getId(), 8);
            appendElement(xml, "NumberOfTickets", booking.getNumberOfTickets(), 8);
            appendElement(xml, "TotalCost", booking.getTotalCost(), 8);
            appendElement(xml, "BookingStatus", booking.getBookingStatus(), 8);
            xml.append("      </Booking>\n");
        });
        xml.append("    </Bookings>\n");

        xml.append("    <Organizer UserID=\"")
                .append(escapeXml(event.getOrganizer().getUsername()))
                .append("\"/>\n");
        appendElement(xml, "Status", event.getStatus(), 4);
        appendElement(xml, "Description", event.getDescription(), 4);
        List<String> media = splitMedia(event.getMediaPhotos());
        if (media.isEmpty()) {
            xml.append("    <Media/>\n");
        } else {
            xml.append("    <Media>\n");
            media.forEach(photo -> appendElement(xml, "Photo", photo, 6));
            xml.append("    </Media>\n");
        }
        xml.append("  </Event>\n");
    }

    private List<String> splitCategories(String category) {
        if (category == null || category.isBlank()) {
            return List.of("General");
        }

        return List.of(category.split(","))
                .stream()
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .toList();
    }

    private List<String> splitMedia(String mediaPhotos) {
        if (mediaPhotos == null || mediaPhotos.isBlank()) {
            return List.of();
        }

        return mediaPhotos.lines()
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .toList();
    }

    private void appendElement(StringBuilder xml, String name, Object value, int spaces) {
        xml.append(" ".repeat(spaces))
                .append("<")
                .append(name)
                .append(">")
                .append(escapeXml(value))
                .append("</")
                .append(name)
                .append(">\n");
    }

    private String escapeXml(Object value) {
        return String.valueOf(value == null ? "" : value)
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
