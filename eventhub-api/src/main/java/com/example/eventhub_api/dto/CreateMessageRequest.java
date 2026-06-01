package com.example.eventhub_api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateMessageRequest {

    @NotNull
    private Long senderId;

    @NotNull
    private Long recipientId;

    private Long eventId;

    @NotBlank
    private String subject;

    @NotBlank
    private String body;
}
