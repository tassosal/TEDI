package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.UserResponse;
import com.example.eventhub_api.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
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
}
