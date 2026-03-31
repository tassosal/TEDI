package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.TicketType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketTypeRepository extends JpaRepository<TicketType, Long> {
}