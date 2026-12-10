package com.coworking.modules.reservation.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AvailabilityResponse(

        UUID spaceUnitId,
        String spaceUnitName,

        OffsetDateTime startAt,
        OffsetDateTime endAt,

        boolean available,
        String message) {
}