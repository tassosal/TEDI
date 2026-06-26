package com.example.eventhub_api.repository;

import com.example.eventhub_api.model.Message;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @EntityGraph(attributePaths = {"sender", "recipient", "event"})
    List<Message> findByRecipientIdAndRecipientDeletedFalseOrderBySentAtDesc(Long recipientId);

    @EntityGraph(attributePaths = {"sender", "recipient", "event"})
    List<Message> findBySenderIdAndSenderDeletedFalseOrderBySentAtDesc(Long senderId);

    long countByRecipientIdAndReadAtIsNullAndRecipientDeletedFalse(Long recipientId);

    boolean existsBySenderIdAndRecipientIdAndEventIdAndRecipientDeletedFalse(
            Long senderId,
            Long recipientId,
            Long eventId
    );
}
