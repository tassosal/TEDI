package com.example.eventhub_api.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RecommendationMetricsResponse {
    private int totalInteractions;
    private int trainInteractions;
    private int holdoutInteractions;
    private int usersEvaluated;
    private int k;
    private double precisionAtK;
    private double recallAtK;
    private double meanAveragePrecisionAtK;
    private double rmse;
    private int factors;
    private int iterations;
    private double learningRate;
    private double regularization;
}
