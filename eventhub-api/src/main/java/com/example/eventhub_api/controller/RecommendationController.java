package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.RecommendationMetricsResponse;
import com.example.eventhub_api.dto.RecommendationResponse;
import com.example.eventhub_api.dto.RecordEventVisitRequest;
import com.example.eventhub_api.service.AuthenticatedUserService;
import com.example.eventhub_api.service.RecommendationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
@Tag(name = "Recommendations", description = "Biased Matrix Factorization recommendations")
public class RecommendationController {

    private final RecommendationService recommendationService;
    private final AuthenticatedUserService authenticatedUserService;

    @PostMapping("/visits")
    @Operation(summary = "Record that a user visited an event")
    public Map<String, String> recordVisit(@Valid @RequestBody RecordEventVisitRequest request) {
        authenticatedUserService.requireSelfOrAdmin(request.getUserId());
        recommendationService.recordVisit(request);
        return Map.of("message", "Visit recorded");
    }

    @GetMapping("/{userId}")
    @Operation(summary = "Get recommended events for a user")
    public List<RecommendationResponse> recommend(@PathVariable Long userId,
                                                  @RequestParam(defaultValue = "5") int limit) {
        authenticatedUserService.requireSelfOrAdmin(userId);
        return recommendationService.recommend(userId, limit);
    }

    @GetMapping("/metrics/evaluate")
    @Operation(summary = "Evaluate recommendation quality with a holdout split")
    public RecommendationMetricsResponse evaluate(@RequestParam(defaultValue = "5") int limit) {
        authenticatedUserService.requireAdmin();
        return recommendationService.evaluate(limit);
    }
}
