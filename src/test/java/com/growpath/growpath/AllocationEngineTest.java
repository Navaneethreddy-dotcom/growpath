package com.growpath.growpath;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.Test;

class AllocationEngineTest {

    private final AllocationEngine engine = new AllocationEngine();

    private List<Integer> percents(int age, RiskLevel risk, int years) {
        return engine.allocate(new PlanRequest(age, 100000, risk, years))
                .stream().map(Bucket::percent).toList();
    }

    // Order: stocks, SIP, gold, debt, cash

    @Test
    void youngMediumRisk() {
        assertEquals(List.of(25, 45, 10, 15, 5), percents(22, RiskLevel.MEDIUM, 10));
    }

    @Test
    void olderLowRiskShortTermStaysAtMinimumEquity() {
        assertEquals(List.of(4, 16, 10, 65, 5), percents(70, RiskLevel.LOW, 2));
    }

    @Test
    void highRiskIsCappedAt80PercentEquity() {
        assertEquals(List.of(36, 44, 10, 5, 5), percents(18, RiskLevel.HIGH, 10));
    }

    @Test
    void amountsAlwaysAddUpToTotal() {
        long total = engine.allocate(new PlanRequest(33, 99999, RiskLevel.MEDIUM, 5))
                .stream().mapToLong(Bucket::amount).sum();
        assertEquals(99999, total);
    }
}
