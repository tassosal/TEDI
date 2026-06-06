package com.example.eventhub_api.dto;

import com.example.eventhub_api.model.Event;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@AllArgsConstructor
public class RecommendationResponse {
    private Event event;
    private double score;
    private String reason;
}
