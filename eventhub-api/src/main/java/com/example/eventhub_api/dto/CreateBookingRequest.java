package com.example.eventhub_api.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateBookingRequest {

    @NotNull
    private Long attendeeId;

    @NotNull
    private Long eventId;

    @NotNull
    private Long ticketTypeId;

    @NotNull
    @Min(1)
    private Integer numberOfTickets;
}