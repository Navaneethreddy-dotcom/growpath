package com.growpath.growpath;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SectorController {

    private final SectorProvider provider;

    public SectorController(SectorProvider provider) {
        this.provider = provider;
    }

    @GetMapping("/api/sectors")
    public List<SectorData> sectors() {
        return provider.getSectors();
    }
}