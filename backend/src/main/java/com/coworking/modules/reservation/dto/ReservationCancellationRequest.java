package com.coworking.modules.reservation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReservationCancellationRequest(

        @NotBlank(message = "O motivo do cancelamento é obrigatório") @Size(max = 1000, message = "O motivo do cancelamento deve ter no máximo 1000 caracteres") String reason) {
}