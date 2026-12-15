package com.growpath.growpath;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class DbSectorProvider implements SectorProvider {

    private final SectorReturnRepository repository;

    public DbSectorProvider(SectorReturnRepository repository) {
        this.repository = repository;
    }

    public List<SectorData> getSectors() {
        return repository.findAll().stream()
                .map(r -> new SectorData(r.getSector(), r.getMonth1(), r.getMonth6(), r.getYear1(),
                        r.getAsOfDate().toString()))
                .toList();
    }
}