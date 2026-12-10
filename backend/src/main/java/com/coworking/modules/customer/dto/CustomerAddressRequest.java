
package com.coworking.modules.customer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerAddressRequest(

        @NotBlank(message = "O CEP é obrigatório") @Pattern(regexp = "\\d{8}", message = "O CEP deve conter 8 números") String postalCode,

        @NotBlank(message = "A rua é obrigatória") @Size(max = 160, message = "A rua deve ter no máximo 160 caracteres") String street,

        @Size(max = 20, message = "O número deve ter no máximo 20 caracteres") String number,

        @Size(max = 100, message = "O complemento deve ter no máximo 100 caracteres") String complement,

        @Size(max = 100, message = "O bairro deve ter no máximo 100 caracteres") String neighborhood,

        @NotBlank(message = "A cidade é obrigatória") @Size(max = 100, message = "A cidade deve ter no máximo 100 caracteres") String city,

        @NotBlank(message = "O estado é obrigatório") @Pattern(regexp = "[A-Za-z]{2}", message = "Informe a sigla do estado com 2 letras") String state,

        @Size(max = 60, message = "O país deve ter no máximo 60 caracteres") String country,

        boolean primary) {
}
