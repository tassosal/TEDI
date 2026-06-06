package com.example.eventhub_api.dto;

import com.example.eventhub_api.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateUserRequest {

    @NotBlank
    private String username;

    @NotBlank
    private String password;

    @NotBlank
    private String firstName;

    @NotBlank
    private String lastName;

    @Email
    @NotBlank
    private String email;

    private String phone;
    private String address;
    private String city;
    private String country;
    private Double latitude;
    private Double longitude;
    private String afm;

    private Role role;
}
