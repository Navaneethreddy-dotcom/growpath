package com.growpath.growpath;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class AllocationEngine {

    private static final int GOLD = 10;
    private static final int CASH = 5;

    public List<Bucket> allocate(PlanRequest r) {
        // Start with "100 minus age", then adjust
        int equity = 100 - r.age();
        if (r.risk() == RiskLevel.LOW) equity -= 15;
        if (r.risk() == RiskLevel.HIGH) equity += 10;
        if (r.years() < 3) equity -= 20;

        int maxEquity = switch (r.risk()) {
            case LOW -> 60;
            case MEDIUM -> 70;
            case HIGH -> 80;
        };
        equity = Math.max(20, Math.min(equity, maxEquity));

        // Part of equity goes to direct stocks, the rest to SIP
        int stockShare = switch (r.risk()) {
            case LOW -> 20;
            case MEDIUM -> 36;
            case HIGH -> 45;
        };
        int stocks = equity * stockShare / 100;
        int sip = equity - stocks;
        int debt = 100 - equity - GOLD - CASH;

        long stocksAmount = r.amount() * stocks / 100;
        long sipAmount = r.amount() * sip / 100;
        long goldAmount = r.amount() * GOLD / 100;
        long cashAmount = r.amount() * CASH / 100;
        // Debt takes the rounding remainder, so the total always matches
        long debtAmount = r.amount() - stocksAmount - sipAmount - goldAmount - cashAmount;

        return List.of(
                new Bucket("Stocks", stocks, stocksAmount),
                new Bucket("SIP (mutual funds)", sip, sipAmount),
                new Bucket("Gold and commodities", GOLD, goldAmount),
                new Bucket("Debt (FD, PPF)", debt, debtAmount),
                new Bucket("Cash", CASH, cashAmount));
    }
}
