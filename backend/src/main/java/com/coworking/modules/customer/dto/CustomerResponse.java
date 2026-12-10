package com.coworking.modules.customer.dto;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerType;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CustomerResponse(
        UUID id,
        CustomerType customerType,
        String fullName,
        String documentNumber,
        String email,
        String phone,
        boolean active,
        String notes,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {

    public static CustomerResponse fromEntity(Customer customer) {
        return new CustomerResponse(
                customer.getId(),
                customer.getCustomerType(),
                customer.getFullName(),
                customer.getDocumentNumber(),
                customer.getEmail(),
                customer.getPhone(),
                customer.isActive(),
                customer.getNotes(),
                customer.getCreatedAt(),
                customer.getUpdatedAt());
    }
}