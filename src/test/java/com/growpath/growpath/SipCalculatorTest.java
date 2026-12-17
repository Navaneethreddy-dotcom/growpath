package com.growpath.growpath;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class SipCalculatorTest {

    private final SipCalculator calculator = new SipCalculator();

    @Test
    void plainSipWithATrueYearlyRate() {
        SipResult r = calculator.calculate(new SipRequest(5000, 10, 12, 0));
        assertEquals(600000, r.invested());
        assertEquals(1120179, r.value());
        assertEquals(520179, r.gain());
    }

    @Test
    void stepUpRaisesThePaymentEveryYear() {
        // 1,000 a month in year 1 and 1,100 in year 2
        SipResult r = calculator.calculate(new SipRequest(1000, 2, 12, 10));
        assertEquals(12000 + 13200, r.invested());
        assertEquals(EXPECTED_STEP_UP_VALUE, r.value());
    }

    @Test
    void stepUpGivesMoreThanPlainSip() {
        SipResult plain = calculator.calculate(new SipRequest(5000, 10, 12, 0));
        SipResult stepped = calculator.calculate(new SipRequest(5000, 10, 12, 10));
        assertTrue(stepped.value() > plain.value());
        assertTrue(stepped.invested() > plain.invested());
    }

    private static final long EXPECTED_STEP_UP_VALUE = 28342L;
}
