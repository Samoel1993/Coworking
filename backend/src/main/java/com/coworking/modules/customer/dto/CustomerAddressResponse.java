
package com.coworking.modules.customer.dto;

import com.coworking.modules.customer.entity.CustomerAddress;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CustomerAddressResponse(
        UUID id,
        UUID customerId,
        String postalCode,
        String street,
        String number,
        String complement,
        String neighborhood,
        String city,
        String state,
        String country,
        boolean primary,
        OffsetDateTime createdAt) {

    public static CustomerAddressResponse fromEntity(
            CustomerAddress address) {

        return new CustomerAddressResponse(
                address.getId(),
                address.getCustomer().getId(),
                address.getPostalCode(),
                address.getStreet(),
                address.getNumber(),
                address.getComplement(),
                address.getNeighborhood(),
                address.getCity(),
                address.getState(),
                address.getCountry(),
                address.isPrimary(),
                address.getCreatedAt());
    }
}
