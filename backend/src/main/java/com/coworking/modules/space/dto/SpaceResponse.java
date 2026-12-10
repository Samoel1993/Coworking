package com.coworking.modules.space.dto;

import com.coworking.modules.space.entity.SpaceType;

import java.time.OffsetDateTime;
import java.util.UUID;

public record SpaceResponse(
        UUID id,
        String name,
        String description,
        SpaceType type,
        String locationDescription,
        boolean active,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}