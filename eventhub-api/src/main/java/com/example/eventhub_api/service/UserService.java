package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.UserResponse;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.model.UserStatus;
import com.example.eventhub_api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public List<UserResponse> getPendingUsers() {
        return userRepository.findAll()
                .stream()
                .filter(user -> user.getStatus() == UserStatus.PENDING)
                .map(this::mapToResponse)
                .toList();
    }

    public UserResponse approveUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        user.setStatus(UserStatus.APPROVED);
        userRepository.save(user);

        return mapToResponse(user);
    }

    public UserResponse rejectUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        user.setStatus(UserStatus.REJECTED);
        userRepository.save(user);

        return mapToResponse(user);
    }

    private UserResponse mapToResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .address(user.getAddress())
                .city(user.getCity())
                .country(user.getCountry())
                .latitude(user.getLatitude())
                .longitude(user.getLongitude())
                .afm(user.getAfm())
                .role(user.getRole().name())
                .status(user.getStatus().name())
                .build();
    }
}
