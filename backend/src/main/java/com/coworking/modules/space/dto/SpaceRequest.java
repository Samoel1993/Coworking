package com.coworking.modules.space.dto;

import com.coworking.modules.space.entity.SpaceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SpaceRequest(

        @NotBlank(message = "O nome do espaço é obrigatório") @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres") String name,

        @Size(max = 1000, message = "A descrição deve ter no máximo 1000 caracteres") String description,

        @NotNull(message = "O tipo do espaço é obrigatório") SpaceType type,

        @Size(max = 255, message = "A localização deve ter no máximo 255 caracteres") String locationDescription

) {
}