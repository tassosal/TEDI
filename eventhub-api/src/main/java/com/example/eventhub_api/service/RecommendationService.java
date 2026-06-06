package com.example.eventhub_api.service;

import com.example.eventhub_api.dto.RecommendationMetricsResponse;
import com.example.eventhub_api.dto.RecommendationResponse;
import com.example.eventhub_api.dto.RecordEventVisitRequest;
import com.example.eventhub_api.model.Booking;
import com.example.eventhub_api.model.BookingStatus;
import com.example.eventhub_api.model.Event;
import com.example.eventhub_api.model.EventStatus;
import com.example.eventhub_api.model.EventVisit;
import com.example.eventhub_api.model.User;
import com.example.eventhub_api.repository.BookingRepository;
import com.example.eventhub_api.repository.EventRepository;
import com.example.eventhub_api.repository.EventVisitRepository;
import com.example.eventhub_api.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class RecommendationService {

    private static final int FACTORS = 8;
    private static final int ITERATIONS = 60;
    private static final double LEARNING_RATE = 0.015;
    private static final double REGULARIZATION = 0.035;

    private final EventVisitRepository eventVisitRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public void recordVisit(RecordEventVisitRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Event event = eventRepository.findById(request.getEventId())
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        eventVisitRepository.save(EventVisit.builder()
                .user(user)
                .event(event)
                .visitedAt(LocalDateTime.now())
                .build());
    }

    public List<RecommendationResponse> recommend(Long userId, int limit) {
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        List<Event> publishedEvents = eventRepository.findByStatus(EventStatus.PUBLISHED);
        if (publishedEvents.isEmpty()) {
            return List.of();
        }

        List<Interaction> interactions = buildInteractions();
        if (interactions.isEmpty() || interactions.stream().noneMatch(interaction -> interaction.userId().equals(userId))) {
            return popularEvents(publishedEvents, limit);
        }

        Model model = train(interactions);
        Set<Long> interactedEventIds = new HashSet<>();
        interactions.stream()
                .filter(interaction -> interaction.userId().equals(userId))
                .forEach(interaction -> interactedEventIds.add(interaction.eventId()));

        List<RecommendationResponse> recommendations = publishedEvents.stream()
                .filter(event -> !interactedEventIds.contains(event.getId()))
                .map(event -> RecommendationResponse.builder()
                        .event(event)
                        .score(model.predict(userId, event.getId()) + categoryBoost(userId, event, interactions))
                        .reason("Biased Matrix Factorization from bookings and event visits")
                        .build())
                .sorted(Comparator.comparingDouble(RecommendationResponse::getScore).reversed())
                .limit(Math.max(1, limit))
                .toList();

        if (recommendations.isEmpty()) {
            return popularEvents(publishedEvents, limit);
        }

        return recommendations;
    }

    public RecommendationMetricsResponse evaluate(int limit) {
        List<Interaction> interactions = buildInteractions();
        int k = Math.max(1, limit);

        if (interactions.size() < 2) {
            return emptyMetrics(interactions.size(), k);
        }

        Map<Long, List<Interaction>> byUser = interactions.stream()
                .collect(Collectors.groupingBy(Interaction::userId, LinkedHashMap::new, Collectors.toList()));
        List<Interaction> trainInteractions = new ArrayList<>();
        List<Interaction> holdoutInteractions = new ArrayList<>();

        for (List<Interaction> userInteractions : byUser.values()) {
            if (userInteractions.size() < 2) {
                trainInteractions.addAll(userInteractions);
                continue;
            }

            holdoutInteractions.add(userInteractions.get(userInteractions.size() - 1));
            trainInteractions.addAll(userInteractions.subList(0, userInteractions.size() - 1));
        }

        if (trainInteractions.isEmpty() || holdoutInteractions.isEmpty()) {
            return emptyMetrics(interactions.size(), k);
        }

        Model model = train(trainInteractions);
        List<Event> publishedEvents = eventRepository.findByStatus(EventStatus.PUBLISHED);
        Map<Long, Set<Long>> trainEventsByUser = trainInteractions.stream()
                .collect(Collectors.groupingBy(
                        Interaction::userId,
                        Collectors.mapping(Interaction::eventId, Collectors.toSet())
                ));
        Map<Long, List<Interaction>> holdoutByUser = holdoutInteractions.stream()
                .collect(Collectors.groupingBy(Interaction::userId));

        double squaredError = 0.0;
        double precisionSum = 0.0;
        double recallSum = 0.0;
        double averagePrecisionSum = 0.0;
        int evaluatedUsers = 0;

        for (Map.Entry<Long, List<Interaction>> entry : holdoutByUser.entrySet()) {
            Long userId = entry.getKey();
            Set<Long> relevantEventIds = entry.getValue().stream()
                    .map(Interaction::eventId)
                    .collect(Collectors.toSet());

            for (Interaction holdout : entry.getValue()) {
                double prediction = model.predict(holdout.userId(), holdout.eventId());
                double error = holdout.rating() - prediction;
                squaredError += error * error;
            }

            Set<Long> trainEventIds = trainEventsByUser.getOrDefault(userId, Set.of());
            List<Long> rankedEventIds = publishedEvents.stream()
                    .filter(event -> !trainEventIds.contains(event.getId()))
                    .map(event -> Map.entry(
                            event.getId(),
                            model.predict(userId, event.getId()) + categoryBoost(userId, event, trainInteractions)
                    ))
                    .sorted(Map.Entry.<Long, Double>comparingByValue().reversed())
                    .limit(k)
                    .map(Map.Entry::getKey)
                    .toList();

            if (rankedEventIds.isEmpty()) {
                continue;
            }

            int hits = 0;
            double averagePrecision = 0.0;
            for (int index = 0; index < rankedEventIds.size(); index++) {
                if (relevantEventIds.contains(rankedEventIds.get(index))) {
                    hits++;
                    averagePrecision += (double) hits / (index + 1);
                }
            }

            precisionSum += (double) hits / k;
            recallSum += relevantEventIds.isEmpty() ? 0.0 : (double) hits / relevantEventIds.size();
            averagePrecisionSum += relevantEventIds.isEmpty() ? 0.0 : averagePrecision / relevantEventIds.size();
            evaluatedUsers++;
        }

        double users = Math.max(1, evaluatedUsers);
        double holdouts = Math.max(1, holdoutInteractions.size());

        return RecommendationMetricsResponse.builder()
                .totalInteractions(interactions.size())
                .trainInteractions(trainInteractions.size())
                .holdoutInteractions(holdoutInteractions.size())
                .usersEvaluated(evaluatedUsers)
                .k(k)
                .precisionAtK(precisionSum / users)
                .recallAtK(recallSum / users)
                .meanAveragePrecisionAtK(averagePrecisionSum / users)
                .rmse(Math.sqrt(squaredError / holdouts))
                .factors(FACTORS)
                .iterations(ITERATIONS)
                .learningRate(LEARNING_RATE)
                .regularization(REGULARIZATION)
                .build();
    }

    private List<Interaction> buildInteractions() {
        Map<String, Interaction> ratingsByPair = new LinkedHashMap<>();

        for (EventVisit visit : eventVisitRepository.findAll()) {
            Long userId = visit.getUser().getId();
            Long eventId = visit.getEvent().getId();
            String key = key(userId, eventId);
            Interaction current = ratingsByPair.get(key);
            double rating = current == null ? 2.0 : Math.min(4.0, current.rating() + 0.25);
            ratingsByPair.put(key, new Interaction(userId, eventId, rating));
        }

        for (Booking booking : bookingRepository.findAll()) {
            if (booking.getBookingStatus() == BookingStatus.CONFIRMED) {
                Long userId = booking.getAttendee().getId();
                Long eventId = booking.getEvent().getId();
                ratingsByPair.put(key(userId, eventId), new Interaction(userId, eventId, 5.0));
            }
        }

        return new ArrayList<>(ratingsByPair.values());
    }

    private Model train(List<Interaction> interactions) {
        Set<Long> userIds = new HashSet<>();
        Set<Long> eventIds = new HashSet<>();
        double global = interactions.stream().mapToDouble(Interaction::rating).average().orElse(0.0);

        for (Interaction interaction : interactions) {
            userIds.add(interaction.userId());
            eventIds.add(interaction.eventId());
        }

        Random random = new Random(42);
        Map<Long, double[]> userFactors = initializeFactors(userIds, random);
        Map<Long, double[]> eventFactors = initializeFactors(eventIds, random);
        Map<Long, Double> userBias = new HashMap<>();
        Map<Long, Double> eventBias = new HashMap<>();

        for (int iteration = 0; iteration < ITERATIONS; iteration++) {
            for (Interaction interaction : interactions) {
                double[] p = userFactors.get(interaction.userId());
                double[] q = eventFactors.get(interaction.eventId());
                double prediction = global
                        + userBias.getOrDefault(interaction.userId(), 0.0)
                        + eventBias.getOrDefault(interaction.eventId(), 0.0)
                        + dot(p, q);
                double error = interaction.rating() - prediction;

                userBias.put(interaction.userId(), userBias.getOrDefault(interaction.userId(), 0.0)
                        + LEARNING_RATE * (error - REGULARIZATION * userBias.getOrDefault(interaction.userId(), 0.0)));
                eventBias.put(interaction.eventId(), eventBias.getOrDefault(interaction.eventId(), 0.0)
                        + LEARNING_RATE * (error - REGULARIZATION * eventBias.getOrDefault(interaction.eventId(), 0.0)));

                for (int factor = 0; factor < FACTORS; factor++) {
                    double oldP = p[factor];
                    p[factor] += LEARNING_RATE * (error * q[factor] - REGULARIZATION * p[factor]);
                    q[factor] += LEARNING_RATE * (error * oldP - REGULARIZATION * q[factor]);
                }
            }
        }

        return new Model(global, userFactors, eventFactors, userBias, eventBias);
    }

    private List<RecommendationResponse> popularEvents(List<Event> publishedEvents, int limit) {
        return publishedEvents.stream()
                .map(event -> RecommendationResponse.builder()
                        .event(event)
                        .score(eventVisitRepository.countByEventId(event.getId())
                                + bookingRepository.findByEventId(event.getId()).stream()
                                .filter(booking -> booking.getBookingStatus() == BookingStatus.CONFIRMED)
                                .count() * 3.0)
                        .reason("Popular published events while personal history is still sparse")
                        .build())
                .sorted(Comparator.comparingDouble(RecommendationResponse::getScore).reversed())
                .limit(Math.max(1, limit))
                .toList();
    }

    private RecommendationMetricsResponse emptyMetrics(int totalInteractions, int k) {
        return RecommendationMetricsResponse.builder()
                .totalInteractions(totalInteractions)
                .trainInteractions(0)
                .holdoutInteractions(0)
                .usersEvaluated(0)
                .k(k)
                .precisionAtK(0.0)
                .recallAtK(0.0)
                .meanAveragePrecisionAtK(0.0)
                .rmse(0.0)
                .factors(FACTORS)
                .iterations(ITERATIONS)
                .learningRate(LEARNING_RATE)
                .regularization(REGULARIZATION)
                .build();
    }

    private double categoryBoost(Long userId, Event candidate, List<Interaction> interactions) {
        if (candidate.getCategory() == null || candidate.getCategory().isBlank()) {
            return 0.0;
        }

        Set<Long> userEventIds = new HashSet<>();
        interactions.stream()
                .filter(interaction -> interaction.userId().equals(userId))
                .forEach(interaction -> userEventIds.add(interaction.eventId()));

        return eventRepository.findAll().stream()
                .filter(event -> userEventIds.contains(event.getId()))
                .filter(event -> event.getCategory() != null)
                .anyMatch(event -> event.getCategory().equalsIgnoreCase(candidate.getCategory())) ? 0.35 : 0.0;
    }

    private Map<Long, double[]> initializeFactors(Set<Long> ids, Random random) {
        Map<Long, double[]> factors = new HashMap<>();
        for (Long id : ids) {
            double[] values = new double[FACTORS];
            for (int i = 0; i < FACTORS; i++) {
                values[i] = (random.nextDouble() - 0.5) * 0.1;
            }
            factors.put(id, values);
        }
        return factors;
    }

    private double dot(double[] left, double[] right) {
        double sum = 0.0;
        for (int i = 0; i < left.length; i++) {
            sum += left[i] * right[i];
        }
        return sum;
    }

    private String key(Long userId, Long eventId) {
        return userId + ":" + eventId;
    }

    private record Interaction(Long userId, Long eventId, double rating) {
    }

    private record Model(double global,
                         Map<Long, double[]> userFactors,
                         Map<Long, double[]> eventFactors,
                         Map<Long, Double> userBias,
                         Map<Long, Double> eventBias) {

        double predict(Long userId, Long eventId) {
            double[] p = userFactors.get(userId);
            double[] q = eventFactors.get(eventId);
            double score = global + userBias.getOrDefault(userId, 0.0) + eventBias.getOrDefault(eventId, 0.0);

            if (p == null || q == null) {
                return score;
            }

            for (int i = 0; i < p.length; i++) {
                score += p[i] * q[i];
            }

            return score;
        }
    }
}
