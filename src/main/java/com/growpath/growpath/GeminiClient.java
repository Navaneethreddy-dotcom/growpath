package com.growpath.growpath;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.json.JsonMapper;

/** Talks to Google's Gemini API. The key comes from local.properties and is never sent to the browser. */
@Component
public class GeminiClient {

    /** One message of the chat: role is "user" or "model". */
    public record Message(String role, String text) {
    }

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private final RestClient client;
    private final String apiKey;
    private final String model;

    public GeminiClient(@Value("${growpath.gemini.api-key:}") String apiKey,
            @Value("${growpath.gemini.model:gemini-3.8-flash}") String model) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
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

        // Google's servers are sometimes busy (HTTP 503): wait a moment and try again, up to 3 times
        RestClientResponseException last = null;
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                return text(call(body));
            } catch (RestClientResponseException e) {
                int status = e.getStatusCode().value();
                if (status != 503 && status != 500) {
                    throw e;
                }
                last = e;
                try {
                    Thread.sleep(1500L * attempt);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
        throw last;
    }

    /** Reads the reply as plain text (Google may label it with an odd content type) and parses the JSON. */
    @SuppressWarnings("unchecked")
    private Map<String, Object> call(Map<String, Object> body) {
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