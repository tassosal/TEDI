package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.AuthResponse;
import com.example.eventhub_api.dto.CreateUserRequest;
import com.example.eventhub_api.dto.LoginRequest;
import com.example.eventhub_api.dto.RecoverPasswordRequest;
import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.model.UserStatus;
import com.example.eventhub_api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthResponse register(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        Role role = request.getRole() != null ? request.getRole() : Role.ATTENDEE;

        User user = User.builder()
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .address(request.getAddress())
                .city(request.getCity())
                .country(request.getCountry())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .afm(request.getAfm())
                .role(role)
                .status(UserStatus.PENDING)
                .build();

        userRepository.save(user);

        return AuthResponse.builder()
            .token(null)
            .id(user.getId())
            .username(user.getUsername())
            .role(user.getRole().name())
            .build();
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsername(),
                        request.getPassword()
                )
        );

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getStatus() == UserStatus.PENDING) {
            throw new IllegalArgumentException("Your account is pending admin approval");
        }

        if (user.getStatus() == UserStatus.REJECTED) {
            throw new IllegalArgumentException("Your account has been rejected");
        }

        String token = jwtService.generateToken(new UserDetailsAdapter(user), user.getRole().name());

        return AuthResponse.builder()
            .token(token)
            .id(user.getId())
            .username(user.getUsername())
            .role(user.getRole().name())
            .build();
    }

    public void recoverPassword(RecoverPasswordRequest request) {
        String identifier = request.getUsernameOrEmail().trim();

        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new IllegalArgumentException("No account was found with that username or email"));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }
}
