package com.coworking.modules.reservation.dto;

import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AvailabilityRequest(

        @NotNull(message = "A unidade do espaço é obrigatória") UUID spaceUnitId,

        @NotNull(message = "A data e hora de início são obrigatórias") OffsetDateTime startAt,

        @NotNull(message = "A data e hora de término são obrigatórias") OffsetDateTime endAt,

        UUID reservationId) {
}