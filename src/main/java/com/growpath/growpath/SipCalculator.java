package com.growpath.growpath;

import org.springframework.stereotype.Service;

@Service
public class SipCalculator {

    public SipResult calculate(SipRequest r) {
        int months = r.years() * 12;
        double i = r.rate() / 12 / 100;

        long invested = r.monthly() * months;
        long value = Math.round(r.monthly() * (Math.pow(1 + i, months) - 1) / i * (1 + i));

        return new SipResult(invested, value, value - invested);
    }
}
