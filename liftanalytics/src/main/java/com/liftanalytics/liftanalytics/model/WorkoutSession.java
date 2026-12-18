package com.liftanalytics.liftanalytics.model;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "workout_sessions")
public class WorkoutSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate sessionDate;

    private String sessionName;

    private String notes;

    public WorkoutSession() {}

    public WorkoutSession(LocalDate sessionDate, String sessionName, String notes) {
        this.sessionDate = sessionDate;
        this.sessionName = sessionName;
        this.notes = notes;
    }

    public Long getId() { return id; }
    public LocalDate getSessionDate() { return sessionDate; }
    public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
    public String getSessionName() { return sessionName; }
    public void setSessionName(String sessionName) { this.sessionName = sessionName; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
