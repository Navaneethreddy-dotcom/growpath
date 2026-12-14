package com.growpath.growpath;

import java.util.List;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
public class PlanController {

    private final AllocationEngine engine;

    public PlanController(AllocationEngine engine) {
        this.engine = engine;
    }

    @PostMapping("/api/plan")
    public List<Bucket> plan(@Valid @RequestBody PlanRequest request) {
        return engine.allocate(request);
    }
}
