package com.growpath.growpath;

import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;

public final class ReturnCalculator {

    private ReturnCalculator() {
    }

    /**
     * Percent change from the NAV on (or just before) the date N months ago to the latest NAV.
     * The list must be sorted newest first. Returns empty if the history is too short.
     */
    public static OptionalDouble percentReturn(List<NavPoint> newestFirst, int months) {
        if (newestFirst.isEmpty()) {
            return OptionalDouble.empty();
        }
        NavPoint latest = newestFirst.get(0);
        LocalDate target = latest.date().minusMonths(months);

        for (NavPoint point : newestFirst) {
            if (!point.date().isAfter(target)) {
                if (point.nav() <= 0) {
                    return OptionalDouble.empty();
                }
                double percent = (latest.nav() / point.nav() - 1) * 100;
                return OptionalDouble.of(Math.round(percent * 100) / 100.0);
            }
        }
        return OptionalDouble.empty();
    }
}
