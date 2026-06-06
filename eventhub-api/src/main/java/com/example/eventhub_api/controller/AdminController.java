package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.UserResponse;
import com.example.eventhub_api.dto.ExportEventResponse;
import com.example.eventhub_api.dto.RecommendationMetricsResponse;
import com.example.eventhub_api.service.EventExportService;
import com.example.eventhub_api.service.RecommendationService;
import com.example.eventhub_api.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Admin approval and management endpoints")
public class AdminController {

    private final UserService userService;
    private final EventExportService eventExportService;
    private final RecommendationService recommendationService;

    @GetMapping("/users")
    @Operation(summary = "Get all users")
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers();
    }

    @GetMapping("/users/pending")
    @Operation(summary = "Get pending users")
    public List<UserResponse> getPendingUsers() {
        return userService.getPendingUsers();
    }

    @PutMapping("/users/{id}/approve")
    @Operation(summary = "Approve user")
    public UserResponse approveUser(@PathVariable Long id) {
        return userService.approveUser(id);
    }

    @PutMapping("/users/{id}/reject")
    @Operation(summary = "Reject user")
    public UserResponse rejectUser(@PathVariable Long id) {
        return userService.rejectUser(id);
    }

    @GetMapping("/events/export/json")
    @Operation(summary = "Export events as JSON")
    public ResponseEntity<List<ExportEventResponse>> exportEventsJson() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=eventhub-events.json")
                .body(eventExportService.exportEventsJson());
    }

    @GetMapping(value = "/events/export/xml", produces = MediaType.APPLICATION_XML_VALUE)
    @Operation(summary = "Export events as XML")
    public ResponseEntity<String> exportEventsXml() {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_XML)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=eventhub-events.xml")
                .body(eventExportService.exportEventsXml());
    }

    @GetMapping("/recommendations/evaluate")
    @Operation(summary = "Evaluate recommendation quality with a holdout split")
    public RecommendationMetricsResponse evaluateRecommendations(@RequestParam(defaultValue = "5") int limit) {
        return recommendationService.evaluate(limit);
    }
}
