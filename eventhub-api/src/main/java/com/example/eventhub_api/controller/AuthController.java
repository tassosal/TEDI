package com.example.eventhub_api.controller;

import com.example.eventhub_api.dto.LoginRequest;
import com.example.eventhub_api.dto.AuthResponse;
import com.example.eventhub_api.dto.CreateUserRequest;
import com.example.eventhub_api.dto.RecoverPasswordRequest;
import com.example.eventhub_api.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Authentication and registration endpoints")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @Operation(summary = "Register a new user", description = "Creates a new user account. Attendees/organizers may require admin approval.", security = {})
    public AuthResponse register(@Valid @RequestBody CreateUserRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    @Operation(summary = "Login", description = "Authenticates a user and returns a JWT token.", security = {})
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/recover-password")
    @Operation(summary = "Recover password", description = "Sets a new password for a user identified by username or email.", security = {})
    public Map<String, String> recoverPassword(@Valid @RequestBody RecoverPasswordRequest request) {
        authService.recoverPassword(request);
        return Map.of("message", "Password updated successfully");
    }
}
