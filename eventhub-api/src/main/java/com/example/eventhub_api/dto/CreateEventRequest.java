package com.example.eventhub_api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class CreateEventRequest {

    @NotBlank
    private String title;

    private String category;

    @NotBlank
    private String eventType;

    @NotBlank
    private String venue;

    private String address;
    private String city;
    private String country;
    private Double latitude;
    private Double longitude;

    @NotNull
    private LocalDateTime startDateTime;

    @NotNull
    private LocalDateTime endDateTime;

    @NotNull
    private Integer capacity;

    private String description;

    @NotNull
    private Long organizerId;

    private List<String> media;

    @Valid
    @NotEmpty
    private List<CreateTicketTypeRequest> ticketTypes;
}
