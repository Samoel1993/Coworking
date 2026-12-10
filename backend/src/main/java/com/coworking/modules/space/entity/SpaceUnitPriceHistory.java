package com.coworking.modules.space.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "space_unit_price_history")
public class SpaceUnitPriceHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "space_unit_id", nullable = false)
    private SpaceUnit spaceUnit;

    @Column(name = "hourly_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyPrice;

    @Column(name = "daily_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal dailyPrice;

    @Column(name = "valid_from", nullable = false)
    private OffsetDateTime validFrom;

    @Column(name = "valid_until")
    private OffsetDateTime validUntil;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected SpaceUnitPriceHistory() {
    }

    public SpaceUnitPriceHistory(
            SpaceUnit spaceUnit,
            BigDecimal hourlyPrice,
            BigDecimal dailyPrice,
            OffsetDateTime validFrom) {

        this.spaceUnit = spaceUnit;
        this.hourlyPrice = hourlyPrice;
        this.dailyPrice = dailyPrice;
        this.validFrom = validFrom;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = OffsetDateTime.now();
        }
    }

    public void closePeriod(OffsetDateTime validUntil) {
        this.validUntil = validUntil;
    }

    public UUID getId() {
        return id;
    }

    public SpaceUnit getSpaceUnit() {
        return spaceUnit;
    }

    public BigDecimal getHourlyPrice() {
        return hourlyPrice;
    }

    public BigDecimal getDailyPrice() {
        return dailyPrice;
    }

    public OffsetDateTime getValidFrom() {
        return validFrom;
    }

    public OffsetDateTime getValidUntil() {
        return validUntil;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}