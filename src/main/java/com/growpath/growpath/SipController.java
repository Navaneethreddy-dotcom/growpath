package com.growpath.growpath;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
public class SipController {

    private final SipCalculator calculator;

    public SipController(SipCalculator calculator) {
        this.calculator = calculator;
    }

    @PostMapping("/api/sip")
    public SipResult sip(@Valid @RequestBody SipRequest request) {
        return calculator.calculate(request);
    }
}
