package com.coworking.modules.space.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SpaceResourceRequest(

        @NotNull(message = "O identificador do recurso é obrigatório") UUID resourceId,

        @NotNull(message = "A quantidade é obrigatória") @Min(value = 1, message = "A quantidade deve ser de pelo menos 1") Integer quantity

) {
}