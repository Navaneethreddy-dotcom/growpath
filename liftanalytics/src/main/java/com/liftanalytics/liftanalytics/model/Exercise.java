package com.liftanalytics.liftanalytics.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "exercises")
public class Exercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false)
    private String muscleGroup;

    private int weeklyTargetSets;

    public Exercise() {}

    public Exercise(String name, String muscleGroup, int weeklyTargetSets) {
        this.name = name;
        this.muscleGroup = muscleGroup;
        this.weeklyTargetSets = weeklyTargetSets;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getMuscleGroup() { return muscleGroup; }
    public void setMuscleGroup(String muscleGroup) { this.muscleGroup = muscleGroup; }
    public int getWeeklyTargetSets() { return weeklyTargetSets; }
    public void setWeeklyTargetSets(int weeklyTargetSets) { this.weeklyTargetSets = weeklyTargetSets; }
}

