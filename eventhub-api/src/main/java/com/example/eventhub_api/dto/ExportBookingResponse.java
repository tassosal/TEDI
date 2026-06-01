package com.example.eventhub_api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
public class ExportBookingResponse {
    private Long id;
    private Long attendeeId;
    private String attendeeUsername;
    private LocalDateTime time;
    private Long ticketTypeId;
    private String ticketTypeName;
    private Integer numberOfTickets;
    private BigDecimal totalCost;
    private String bookingStatus;
}
