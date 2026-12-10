package com.coworking.modules.space.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResourceRequest(

        @NotBlank(message = "O nome do recurso é obrigatório") @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres") String name,

        @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres") String description

) {
}