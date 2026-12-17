package com.growpath.growpath;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record SipRequest(
        @Min(100) @Max(1000000) long monthly,
        @Min(1) @Max(40) int years,
        @Min(1) @Max(30) double rate,
        @Min(0) @Max(50) double stepUp) {
}