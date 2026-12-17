package com.growpath.growpath;

import org.springframework.stereotype.Service;

@Service
public class SipCalculator {

    /**
     * Month by month: the SIP is paid at the start of each month, then the balance grows for that month.
     * With a step-up, the monthly amount rises by stepUp percent at the start of every new year.
     */
    public SipResult calculate(SipRequest r) {
        int months = r.years() * 12;
        // The yearly return is a true yearly rate (CAGR): 12% a year turns 100 into 112 after one year
        double monthlyRate = Math.pow(1 + r.rate() / 100, 1.0 / 12) - 1;
        double yearlyGrowth = 1 + r.stepUp() / 100;

        double balance = 0;
        double invested = 0;
        for (int month = 0; month < months; month++) {
            int yearIndex = month / 12;
            double payment = r.monthly() * Math.pow(yearlyGrowth, yearIndex);
            invested += payment;
            balance = (balance + payment) * (1 + monthlyRate);
        }

        long investedRounded = Math.round(invested);
        long value = Math.round(balance);
        return new SipResult(investedRounded, value, value - investedRounded);
    }
}