
package com.coworking.modules.customer.controller;

import com.coworking.modules.customer.dto.CustomerAddressRequest;
import com.coworking.modules.customer.dto.CustomerAddressResponse;
import com.coworking.modules.customer.service.CustomerAddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/customers/{customerId}/addresses")
public class CustomerAddressController {

    private final CustomerAddressService addressService;

    public CustomerAddressController(
            CustomerAddressService addressService) {
        this.addressService = addressService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerAddressResponse create(
            @PathVariable UUID customerId,
            @Valid @RequestBody CustomerAddressRequest request) {

        return addressService.create(customerId, request);
    }

    @GetMapping
    public List<CustomerAddressResponse> findAll(
            @PathVariable UUID customerId) {

        return addressService.findAll(customerId);
    }

    @GetMapping("/{addressId}")
    public CustomerAddressResponse findById(
            @PathVariable UUID customerId,
            @PathVariable UUID addressId) {

        return addressService.findById(customerId, addressId);
    }

    @PutMapping("/{addressId}")
    public CustomerAddressResponse update(
            @PathVariable UUID customerId,
            @PathVariable UUID addressId,
            @Valid @RequestBody CustomerAddressRequest request) {

        return addressService.update(customerId, addressId, request);
    }
}
