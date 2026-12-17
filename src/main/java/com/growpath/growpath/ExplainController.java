package com.growpath.growpath;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
public class ExplainController {

    private static final Logger log = LoggerFactory.getLogger(ExplainController.class);
    private static final int MAX_PER_MINUTE = 8;

    private final GeminiClient gemini;
    private final Map<String, Deque<Long>> recent = new ConcurrentHashMap<>();

    public ExplainController(GeminiClient gemini) {
        this.gemini = gemini;
    }

    @PostMapping("/api/explain")
    public Map<String, String> explain(@Valid @RequestBody ExplainRequest request, HttpServletRequest http) {
        if (!gemini.configured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The AI helper is not set up yet. The rest of GrowPath works normally.");
        }

        double total = request.plan().stream().mapToDouble(ExplainRequest.Line::percent).sum();
        if (total < 98 || total > 102) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The plan does not add up to 100%.");
        }
        if (tooMany(http.getRemoteAddr())) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait a minute before asking again.");
        }

        try {
            String answer = gemini.ask(ExplainPrompt.system(request), messages(request));
            return Map.of("answer", answer);
        } catch (RestClientResponseException e) {
            log.warn("Gemini replied with HTTP {}", e.getStatusCode().value());
            if (e.getStatusCode().value() == 429) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "The AI helper is busy. Try again in a minute.");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI helper could not answer right now.");
        } catch (RuntimeException e) {
            log.warn("Gemini call failed: {} - {}", e.getClass().getSimpleName(), e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI helper could not answer right now.");
        }
    }

    /** Last few turns of the chat, then the new question. Gemini wants the roles "user" and "model". */
    private static List<GeminiClient.Message> messages(ExplainRequest request) {
        List<GeminiClient.Message> list = new ArrayList<>();
        if (request.history() != null) {
            for (ExplainRequest.Turn turn : request.history()) {
                String role = "user".equals(turn.role()) ? "user" : "model";
                if (list.isEmpty() && role.equals("model")) {
                    continue; // a chat must begin with the user
                }
                list.add(new GeminiClient.Message(role, turn.text()));
            }
        }
        String question = request.question() == null || request.question().isBlank()
                ? "Explain my plan in simple words."
                : request.question().trim();
        list.add(new GeminiClient.Message("user", question));
        return list;
    }

    /** Small guard so one visitor cannot use up the free quota. */
    private boolean tooMany(String who) {
        long now = System.currentTimeMillis();
        Deque<Long> times = recent.computeIfAbsent(who, k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && now - times.peekFirst() > 60_000) {
                times.pollFirst();
            }
            if (times.size() >= MAX_PER_MINUTE) {
                return true;
            }
            times.addLast(now);
            return false;
        }
    }
}