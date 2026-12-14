package com.growpath.growpath;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PlanRequest(
        @Min(18) @Max(80) int age,
        @Min(1000) @Max(100000000) long amount,
        @NotNull RiskLevel risk,
        @Min(1) @Max(40) int years) {
}
