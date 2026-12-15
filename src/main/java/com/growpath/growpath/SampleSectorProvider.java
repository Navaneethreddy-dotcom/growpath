package com.growpath.growpath;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class SampleSectorProvider implements SectorProvider {

    // Made-up numbers, only for building the page
    public List<SectorData> getSectors() {
        return List.of(
                new SectorData("Banking", 1.2, 6.5, 11.0),
                new SectorData("IT", -0.8, 4.0, 14.5),
                new SectorData("Pharma", 2.1, 8.2, 9.3),
                new SectorData("Auto", 0.5, 3.1, 16.0),
                new SectorData("FMCG", 0.9, 2.4, 6.8));
    }
}