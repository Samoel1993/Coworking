package com.coworking.modules.space.dto;

import com.coworking.modules.space.entity.SpaceUnitStatus;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record SpaceUnitResponse(
        UUID id,
        UUID spaceId,
        String spaceName,
        String name,
        String description,
        Integer capacity,
        BigDecimal hourlyPrice,
        BigDecimal dailyPrice,
        SpaceUnitStatus status,
        boolean active,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}