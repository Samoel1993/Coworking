package com.coworking.modules.reservation.dto;

import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.entity.ReservationPricingType;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ReservationResponse(

        UUID id,

        UUID customerId,
        String customerName,

        UUID spaceId,
        String spaceName,

        UUID spaceUnitId,
        String spaceUnitName,

        OffsetDateTime startAt,
        OffsetDateTime endAt,

        ReservationStatus status,
        ReservationPricingType pricingType,

        BigDecimal unitPrice,
        BigDecimal totalAmount,

        String notes,

        String cancellationReason,
        OffsetDateTime cancelledAt,

        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}