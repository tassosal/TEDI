package com.example.eventhub_api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class ExportEventResponse {
    private Long id;
    private String title;
    private List<String> categories;
    private String eventType;
    private String venue;
    private String address;
    private String city;
    private String country;
    private Double latitude;
    private Double longitude;
    private LocalDateTime startDateTime;
    private LocalDateTime endDateTime;
    private Integer capacity;
    private List<ExportTicketTypeResponse> ticketTypes;
    private List<ExportBookingResponse> bookings;
    private Long organizerId;
    private String organizerUsername;
    private String status;
    private String description;
    private List<String> media;
}
