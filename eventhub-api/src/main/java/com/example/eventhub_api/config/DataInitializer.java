package com.example.eventhub_api.config;

import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.model.UserStatus;
import com.example.eventhub_api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByUsername("admin")) {
            User admin = User.builder()
                    .username("admin")
                    .password(passwordEncoder.encode("admin123"))
                    .firstName("System")
                    .lastName("Admin")
                    .email("admin@eventhub.local")
                    .role(Role.ADMIN)
                    .status(UserStatus.APPROVED)
                    .build();

            userRepository.save(admin);
        }
    }
}