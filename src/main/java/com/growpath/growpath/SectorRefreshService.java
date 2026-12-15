package com.growpath.growpath;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class SectorRefreshService {

    private static final Logger log = LoggerFactory.getLogger(SectorRefreshService.class);

    private final SectorReturnRepository repository;
    private final MfapiClient client;
    private final Map<String, String> funds = new LinkedHashMap<>();

    public SectorRefreshService(SectorReturnRepository repository, MfapiClient client,
            @Value("${growpath.sector-funds:}") String config) {
        this.repository = repository;
        this.client = client;

        // Format: Banking:119551,IT:120503
        for (String part : config.split(",")) {
            String[] pair = part.trim().split(":");
            if (pair.length == 2 && !pair[0].isBlank() && pair[1].trim().matches("\\d+")) {
                funds.put(pair[0].trim(), pair[1].trim());
            } else if (!part.isBlank()) {
                log.warn("Ignoring bad sector fund entry: '{}'", part);
            }
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    public void refreshAtStartIfNeeded() {
        if (funds.isEmpty()) {
            log.warn("No growpath.sector-funds configured, so sector data will stay empty.");
            return;
        }
        if (isStale()) {
            CompletableFuture.runAsync(this::refreshAll);
        }
    }

    @Scheduled(cron = "0 30 7 * * *", zone = "Asia/Kolkata")
    public void refreshDaily() {
        refreshAll();
    }

    boolean isStale() {
        List<SectorReturn> saved = repository.findAll();
        LocalDateTime limit = LocalDateTime.now().minusHours(20);
        return funds.keySet().stream().anyMatch(sector -> saved.stream()
                .noneMatch(r -> r.getSector().equals(sector) && r.getUpdatedAt().isAfter(limit)));
    }

    public void refreshAll() {
        funds.forEach((sector, code) -> {
            try {
                List<NavPoint> history = client.history(code);
                OptionalDouble m1 = ReturnCalculator.percentReturn(history, 1);
                OptionalDouble m6 = ReturnCalculator.percentReturn(history, 6);
                OptionalDouble y1 = ReturnCalculator.percentReturn(history, 12);

                if (m1.isEmpty() || m6.isEmpty() || y1.isEmpty()) {
                    log.warn("Skipping {}: fund {} has less than 1 year of history", sector, code);
                    return;
                }
                repository.save(new SectorReturn(sector, code, m1.getAsDouble(), m6.getAsDouble(),
                        y1.getAsDouble(), history.get(0).date(), LocalDateTime.now()));
                log.info("Updated {} from fund {}", sector, code);
            } catch (Exception e) {
                // Keep the old saved numbers if the fetch fails
                log.warn("Could not update {} (fund {}): {}", sector, code, e.getMessage());
            }
        });
    }
}