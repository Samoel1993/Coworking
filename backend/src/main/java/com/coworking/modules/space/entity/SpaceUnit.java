
package com.coworking.modules.space.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "space_units")
public class SpaceUnit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "space_id", nullable = false)
    private Space space;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private Integer capacity;

    @Column(name = "hourly_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyPrice;

    @Column(name = "daily_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal dailyPrice;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SpaceUnitStatus status = SpaceUnitStatus.AVAILABLE;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected SpaceUnit() {
    }

    public SpaceUnit(
            Space space,
            String name,
            String description,
            Integer capacity,
            BigDecimal hourlyPrice,
            BigDecimal dailyPrice) {

        this.space = space;
        this.name = name;
        this.description = description;
        this.capacity = capacity;
        this.hourlyPrice = hourlyPrice;
        this.dailyPrice = dailyPrice;
        this.status = SpaceUnitStatus.AVAILABLE;
        this.active = true;
    }

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }

    public void update(
            String name,
            String description,
            Integer capacity,
            BigDecimal hourlyPrice,
            BigDecimal dailyPrice) {

        this.name = name;
        this.description = description;
        this.capacity = capacity;
        this.hourlyPrice = hourlyPrice;
        this.dailyPrice = dailyPrice;
    }

    public void updateStatus(SpaceUnitStatus status) {
        this.status = status;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public UUID getId() {
        return id;
    }

    public Space getSpace() {
        return space;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public BigDecimal getHourlyPrice() {
        return hourlyPrice;
    }

    public BigDecimal getDailyPrice() {
        return dailyPrice;
    }

    public SpaceUnitStatus getStatus() {
        return status;
    }

    public boolean isActive() {
        return active;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
