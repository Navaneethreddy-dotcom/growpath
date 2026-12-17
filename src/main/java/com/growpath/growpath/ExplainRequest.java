package com.growpath.growpath;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** What the chat box sends: the user's inputs, the plan they are looking at, and their question. */
public record ExplainRequest(
        @Min(18) @Max(80) int age,
        @NotNull RiskLevel risk,
        @Min(1) @Max(40) int years,
        @Min(1000) @Max(100_000_000) long amount,
        @NotBlank String mode,
        @NotBlank String language,
        @Size(max = 300) String question,
        @Size(max = 8) List<@Valid Turn> history,
        @NotEmpty @Size(max = 8) List<@Valid Line> plan) {

    public record Turn(@NotBlank String role, @NotBlank @Size(max = 1500) String text) {
    }

    public record Line(@NotBlank @Size(max = 60) String name,
            @Min(0) @Max(100) double percent,
            @Min(0) long amount) {
    }
}