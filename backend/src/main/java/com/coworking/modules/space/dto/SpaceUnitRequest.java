package com.coworking.modules.space.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record SpaceUnitRequest(

        @NotBlank(message = "O nome da unidade é obrigatório") @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres") String name,

        @Size(max = 1000, message = "A descrição deve ter no máximo 1000 caracteres") String description,

        @NotNull(message = "A capacidade é obrigatória") @Min(value = 1, message = "A capacidade deve ser de pelo menos 1 pessoa") Integer capacity,

        @NotNull(message = "O preço por hora é obrigatório") @DecimalMin(value = "0.00", message = "O preço por hora não pode ser negativo") BigDecimal hourlyPrice,

        @NotNull(message = "O preço por diária é obrigatório") @DecimalMin(value = "0.00", message = "O preço por diária não pode ser negativo") BigDecimal dailyPrice

) {
}