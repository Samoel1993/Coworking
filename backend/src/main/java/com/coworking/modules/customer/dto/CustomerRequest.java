package com.coworking.modules.customer.dto;

import com.coworking.modules.customer.entity.CustomerType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CustomerRequest(

        @NotNull(message = "O tipo de cliente é obrigatório") CustomerType customerType,

        @NotBlank(message = "O nome é obrigatório") @Size(max = 160, message = "O nome deve ter no máximo 160 caracteres") String fullName,

        @NotBlank(message = "O CPF ou CNPJ é obrigatório") @Size(max = 18, message = "O documento possui tamanho inválido") String documentNumber,

        @Email(message = "Informe um e-mail válido") @Size(max = 254, message = "O e-mail deve ter no máximo 254 caracteres") String email,

        @Size(max = 30, message = "O telefone deve ter no máximo 30 caracteres") String phone,

        String notes) {
}
