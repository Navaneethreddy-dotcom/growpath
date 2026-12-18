package com.liftanalytics.liftanalytics.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "set_logs")
public class SetLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "session_id", nullable = false)
    private WorkoutSession workoutSession;

    @ManyToOne
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(nullable = false)
    private double weightKg;

    @Column(nullable = false)
    private int reps;

    private double rpe;

    private double estimated1rm;

    public SetLog() {}

    public SetLog(WorkoutSession workoutSession, Exercise exercise, double weightKg, int reps, double rpe, double estimated1rm) {
        this.workoutSession = workoutSession;
        this.exercise = exercise;
        this.weightKg = weightKg;
        this.reps = reps;
        this.rpe = rpe;
        this.estimated1rm = estimated1rm;
    }

    public Long getId() { return id; }
    public WorkoutSession getWorkoutSession() { return workoutSession; }
    public void setWorkoutSession(WorkoutSession workoutSession) { this.workoutSession = workoutSession; }
    public Exercise getExercise() { return exercise; }
    public void setExercise(Exercise exercise) { this.exercise = exercise; }
    public double getWeightKg() { return weightKg; }
    public void setWeightKg(double weightKg) { this.weightKg = weightKg; }
    public int getReps() { return reps; }
    public void setReps(int reps) { this.reps = reps; }
    public double getRpe() { return rpe; }
    public void setRpe(double rpe) { this.rpe = rpe; }
    public double getEstimated1rm() { return estimated1rm; }
    public void setEstimated1rm(double estimated1rm) { this.estimated1rm = estimated1rm; }
}
