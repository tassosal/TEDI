package com.example.eventhub_api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
public class ExportTicketTypeResponse {
    private Long id;
    private String name;
    private BigDecimal price;
    private Integer quantity;
    private Integer available;
}
