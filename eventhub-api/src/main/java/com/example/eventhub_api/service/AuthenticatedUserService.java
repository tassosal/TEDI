package com.example.eventhub_api.service;

import com.example.eventhub_api.model.Role;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthenticatedUserService {

    private final UserRepository userRepository;

    public User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (!isRealAuthentication(authentication)) {
            throw new IllegalArgumentException("Please login before using this feature");
        }

        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
    }

    public Optional<User> currentUserOptional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (!isRealAuthentication(authentication)) {
            return Optional.empty();
        }

        return userRepository.findByUsername(authentication.getName());
    }

    public void requireSelfOrAdmin(Long requestedUserId) {
        User currentUser = currentUser();

        if (currentUser.getRole() != Role.ADMIN && !currentUser.getId().equals(requestedUserId)) {
            throw new IllegalArgumentException("You can access only your own data");
        }
    }

    public void requireAdmin() {
        if (currentUser().getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Only administrators can use this feature");
        }
    }

    private boolean isRealAuthentication(Authentication authentication) {
        return authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken);
    }
}
