package com.coworking.modules.reservation.dto;

import com.coworking.modules.reservation.entity.ReservationPricingType;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ReservationRequest(

        @NotNull(message = "O cliente é obrigatório") UUID customerId,

        @NotNull(message = "A unidade do espaço é obrigatória") UUID spaceUnitId,

        @NotNull(message = "A data e hora de início são obrigatórias") OffsetDateTime startAt,

        @NotNull(message = "A data e hora de término são obrigatórias") OffsetDateTime endAt,

        @NotNull(message = "O tipo de cobrança é obrigatório") ReservationPricingType pricingType,

        @Size(max = 2000, message = "As observações devem ter no máximo 2000 caracteres") String notes) {
}