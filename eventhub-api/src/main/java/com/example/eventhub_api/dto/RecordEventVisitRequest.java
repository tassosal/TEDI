package com.example.eventhub_api.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class RecordEventVisitRequest {

    @NotNull
    private Long userId;

    @NotNull
    private Long eventId;
}
