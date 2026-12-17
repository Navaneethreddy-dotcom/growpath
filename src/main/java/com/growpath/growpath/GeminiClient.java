package com.growpath.growpath;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.json.JsonMapper;

/** Talks to Google's Gemini API. The key comes from local.properties and is never sent to the browser. */
@Component
public class GeminiClient {

    /** One message of the chat: role is "user" or "model". */
    public record Message(String role, String text) {
    }

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private final RestClient client;
    private final String apiKey;
    private final List<String> models = new ArrayList<>();

    public GeminiClient(@Value("${growpath.gemini.api-key:}") String apiKey,
            @Value("${growpath.gemini.model:gemini-3.8-flash}") String model,
            @Value("${growpath.gemini.fallback-models:gemini-flash-latest,gemini-flash-lite-latest}") String fallbacks) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.models.add(model.trim());
        for (String name : fallbacks.split(",")) {
            if (!name.isBlank() && !models.contains(name.trim())) {
                models.add(name.trim());
            }
        }
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(40_000);
        this.client = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com/v1beta")
                .requestFactory(factory)
                .build();
    }

    public boolean configured() {
        return !apiKey.isEmpty() && !apiKey.startsWith("your_");
    }

    public String ask(String system, List<Message> messages) {
        List<Map<String, Object>> contents = new ArrayList<>();
        for (Message m : messages) {
            contents.add(Map.of("role", m.role(), "parts", List.of(Map.of("text", m.text()))));
        }
        Map<String, Object> body = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", system))),
                "contents", contents,
                "generationConfig", Map.of("maxOutputTokens", 1500, "temperature", 0.4));

        // Try the main model first. If Google says it is busy (503), missing (404) or over its limit (429),
        // or the reply cannot be read, wait a moment, retry once, then move on to the next model.
        RuntimeException last = null;
        for (String model : models) {
            for (int attempt = 1; attempt <= 2; attempt++) {
                try {
                    String answer = text(call(model, body));
                    log.info("Gemini answered using {}", model);
                    return answer;
                } catch (RestClientResponseException e) {
                    int status = e.getStatusCode().value();
                    log.warn("Gemini model {} returned HTTP {} (try {})", model, status, attempt);
                    if (status != 503 && status != 500 && status != 404 && status != 429) {
                        throw e; // a wrong key or bad request will not get better with another model
                    }
                    last = e;
                    if (status == 404 || status == 429) {
                        break; // go straight to the next model
                    }
                } catch (RestClientException e) {
                    last = new IllegalStateException("Reading Gemini's reply failed: " + rootMessage(e), e);
                    log.warn("Gemini model {} failed: {} (try {})", model, rootMessage(e), attempt);
                }
                try {
                    Thread.sleep(1200L);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw last;
                }
            }
        }
        throw last;
    }

    private static String rootMessage(Throwable t) {
        while (t.getCause() != null && t.getCause() != t) {
            t = t.getCause();
        }
        return t.getClass().getSimpleName() + ": " + t.getMessage();
    }

    /** Reads the reply as plain text (Google may label it with an odd content type) and parses the JSON. */
    @SuppressWarnings("unchecked")
    private Map<String, Object> call(String model, Map<String, Object> body) {
        String raw = client.post()
                .uri("/models/{model}:generateContent", model)
                .header("x-goog-api-key", apiKey)
                .body(body)
                .retrieve()
                .body(String.class);
        if (raw == null || !raw.trim().startsWith("{")) {
            String start = raw == null ? "nothing" : raw.substring(0, Math.min(raw.length(), 200));
            throw new IllegalStateException("Gemini reply was not JSON, it started with: " + start);
        }
        return MAPPER.readValue(raw, Map.class);
    }

    /** Reads candidates[0].content.parts[*].text from the reply. */
    @SuppressWarnings("unchecked")
    private static String text(Map<String, Object> response) {
        StringBuilder text = new StringBuilder();
        Object candidates = response == null ? null : response.get("candidates");
        if (candidates instanceof List<?> list && !list.isEmpty() && list.get(0) instanceof Map<?, ?> candidate) {
            Object content = candidate.get("content");
            if (content instanceof Map<?, ?> c && c.get("parts") instanceof List<?> parts) {
                for (Object part : parts) {
                    if (part instanceof Map<?, ?> p && p.get("text") instanceof String s) {
                        text.append(s);
                    }
                }
            }
            if (text.toString().isBlank()) {
                throw new IllegalStateException("Gemini gave no text, finishReason=" + candidate.get("finishReason"));
            }
        }
        if (text.toString().isBlank()) {
            throw new IllegalStateException("Gemini gave no candidates, promptFeedback="
                    + (response == null ? null : response.get("promptFeedback")));
        }
        return text.toString().trim();
    }
}