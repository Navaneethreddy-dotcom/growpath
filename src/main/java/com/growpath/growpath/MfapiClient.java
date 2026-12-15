package com.growpath.growpath;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class MfapiClient {

    public record Entry(String date, String nav) {
    }

    public record Response(String status, List<Entry> data) {
    }

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd-MM-yyyy");

    private final RestClient client;

    public MfapiClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(30_000);
        this.client = RestClient.builder().baseUrl("https://api.mfapi.in").requestFactory(factory).build();
    }

    /** NAV history of one fund, newest first. */
    public List<NavPoint> history(String schemeCode) {
        Response response = client.get().uri("/mf/{code}", schemeCode).retrieve().body(Response.class);
        if (response == null || response.data() == null || response.data().isEmpty()) {
            throw new IllegalStateException("No NAV data for scheme " + schemeCode);
        }

        List<NavPoint> points = new ArrayList<>();
        for (Entry entry : response.data()) {
            try {
                points.add(new NavPoint(LocalDate.parse(entry.date(), DATE), Double.parseDouble(entry.nav())));
            } catch (RuntimeException e) {
                // skip a bad row
            }
        }
        points.sort(Comparator.comparing(NavPoint::date).reversed());
        return points;
    }
}