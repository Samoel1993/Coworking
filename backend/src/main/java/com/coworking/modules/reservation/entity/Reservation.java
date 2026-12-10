package com.coworking.modules.reservation.entity;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.space.entity.SpaceUnit;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "space_unit_id", nullable = false)
    private SpaceUnit spaceUnit;

    @Column(name = "start_at", nullable = false)
    private OffsetDateTime startAt;

    @Column(name = "end_at", nullable = false)
    private OffsetDateTime endAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status = ReservationStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "pricing_type", nullable = false, length = 20)
    private ReservationPricingType pricingType;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "cancellation_reason", columnDefinition = "TEXT")
    private String cancellationReason;

    @Column(name = "cancelled_at")
    private OffsetDateTime cancelledAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected Reservation() {
    }

    public Reservation(
            Customer customer,
            SpaceUnit spaceUnit,
            OffsetDateTime startAt,
            OffsetDateTime endAt,
            ReservationPricingType pricingType,
            BigDecimal unitPrice,
            BigDecimal totalAmount,
            String notes) {

        this.customer = customer;
        this.spaceUnit = spaceUnit;
        this.startAt = startAt;
        this.endAt = endAt;
        this.pricingType = pricingType;
        this.unitPrice = unitPrice;
        this.totalAmount = totalAmount;
        this.notes = notes;
        this.status = ReservationStatus.PENDING;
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
            Customer customer,
            SpaceUnit spaceUnit,
            OffsetDateTime startAt,
            OffsetDateTime endAt,
            ReservationPricingType pricingType,
            BigDecimal unitPrice,
            BigDecimal totalAmount,
            String notes) {

        if (this.status != ReservationStatus.PENDING) {
            throw new IllegalStateException(
                    "Somente reservas pendentes podem ser editadas");
        }

        this.customer = customer;
        this.spaceUnit = spaceUnit;
        this.startAt = startAt;
        this.endAt = endAt;
        this.pricingType = pricingType;
        this.unitPrice = unitPrice;
        this.totalAmount = totalAmount;
        this.notes = notes;
    }

    public void confirm() {

        if (this.status != ReservationStatus.PENDING) {
            throw new IllegalStateException(
                    "Somente reservas pendentes podem ser confirmadas");
        }

        this.status = ReservationStatus.CONFIRMED;
    }

    public void complete() {

        if (this.status != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Somente reservas confirmadas podem ser concluídas");
        }

        this.status = ReservationStatus.COMPLETED;
    }

    public void cancel(String reason) {

        if (this.status != ReservationStatus.PENDING
                && this.status != ReservationStatus.CONFIRMED) {

            throw new IllegalStateException(
                    "Somente reservas pendentes ou confirmadas podem ser canceladas");
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "O motivo do cancelamento é obrigatório");
        }

        this.status = ReservationStatus.CANCELLED;
        this.cancellationReason = reason.trim();
        this.cancelledAt = OffsetDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public Customer getCustomer() {
        return customer;
    }

    public SpaceUnit getSpaceUnit() {
        return spaceUnit;
    }

    public OffsetDateTime getStartAt() {
        return startAt;
    }

    public OffsetDateTime getEndAt() {
        return endAt;
    }

    public ReservationStatus getStatus() {
        return status;
    }

    public ReservationPricingType getPricingType() {
        return pricingType;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getNotes() {
        return notes;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }

    public OffsetDateTime getCancelledAt() {
        return cancelledAt;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}