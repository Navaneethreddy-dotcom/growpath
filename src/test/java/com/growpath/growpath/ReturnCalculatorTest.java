package com.growpath.growpath;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

class ReturnCalculatorTest {

    // Newest first
    private final List<NavPoint> navs = List.of(
            new NavPoint(LocalDate.of(2026, 12, 14), 120),
            new NavPoint(LocalDate.of(2026, 11, 13), 110),   // just before 1 month ago
            new NavPoint(LocalDate.of(2026, 6, 12), 100),    // just before 6 months ago
            new NavPoint(LocalDate.of(2025, 12, 12), 80));   // just before 1 year ago

    @Test
    void oneMonth() {
        assertEquals(9.09, ReturnCalculator.percentReturn(navs, 1).getAsDouble(), 0.001);
    }

    @Test
    void sixMonths() {
        assertEquals(20.0, ReturnCalculator.percentReturn(navs, 6).getAsDouble(), 0.001);
    }

    @Test
    void oneYear() {
        assertEquals(50.0, ReturnCalculator.percentReturn(navs, 12).getAsDouble(), 0.001);
    }

    @Test
    void historyTooShortGivesEmpty() {
        assertTrue(ReturnCalculator.percentReturn(navs.subList(0, 2), 12).isEmpty());
    }

    @Test
    void emptyListGivesEmpty() {
        assertTrue(ReturnCalculator.percentReturn(List.of(), 1).isEmpty());
    }
}