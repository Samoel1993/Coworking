package com.coworking.modules.space.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ResourceResponse(
        UUID id,
        String name,
        String description,
        boolean active,
        OffsetDateTime createdAt) {
}