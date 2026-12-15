package com.growpath.growpath;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "sector_returns")
public class SectorReturn {

    @Id
    private String sector;
    private String schemeCode;
    private double month1;
    private double month6;
    private double year1;
    private LocalDate asOfDate;
    private LocalDateTime updatedAt;

    protected SectorReturn() {
    }

    public SectorReturn(String sector, String schemeCode, double month1, double month6, double year1,
            LocalDate asOfDate, LocalDateTime updatedAt) {
        this.sector = sector;
        this.schemeCode = schemeCode;
        this.month1 = month1;
        this.month6 = month6;
        this.year1 = year1;
        this.asOfDate = asOfDate;
        this.updatedAt = updatedAt;
    }

    public String getSector() { return sector; }
    public String getSchemeCode() { return schemeCode; }
    public double getMonth1() { return month1; }
    public double getMonth6() { return month6; }
    public double getYear1() { return year1; }
    public LocalDate getAsOfDate() { return asOfDate; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}