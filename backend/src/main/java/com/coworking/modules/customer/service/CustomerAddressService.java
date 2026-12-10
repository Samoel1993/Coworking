
package com.coworking.modules.customer.service;

import com.coworking.modules.customer.dto.CustomerAddressRequest;
import com.coworking.modules.customer.dto.CustomerAddressResponse;
import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerAddress;
import com.coworking.modules.customer.repository.CustomerAddressRepository;
import com.coworking.modules.customer.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class CustomerAddressService {

    private final CustomerAddressRepository addressRepository;
    private final CustomerRepository customerRepository;

    public CustomerAddressService(
            CustomerAddressRepository addressRepository,
            CustomerRepository customerRepository) {
        this.addressRepository = addressRepository;
        this.customerRepository = customerRepository;
    }

    @Transactional
    public CustomerAddressResponse create(
            UUID customerId,
            CustomerAddressRequest request) {

        Customer customer = getCustomer(customerId);

        boolean hasPrimaryAddress = addressRepository.existsByCustomerIdAndPrimaryTrue(customerId);

        boolean primary = !hasPrimaryAddress || request.primary();

        if (primary) {
            addressRepository.clearPrimaryByCustomerId(customerId);
        }

        CustomerAddress address = new CustomerAddress(
                customer,
                normalizePostalCode(request.postalCode()),
                request.street().trim(),
                request.number(),
                request.complement(),
                request.neighborhood(),
                request.city().trim(),
                normalizeState(request.state()),
                request.country(),
                primary);

        return CustomerAddressResponse.fromEntity(
                addressRepository.saveAndFlush(address));
    }

    @Transactional(readOnly = true)
    public List<CustomerAddressResponse> findAll(UUID customerId) {
        getCustomer(customerId);

        return addressRepository
                .findAllByCustomerIdOrderByPrimaryDescCreatedAtDesc(customerId)
                .stream()
                .map(CustomerAddressResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerAddressResponse findById(
            UUID customerId,
            UUID addressId) {

        CustomerAddress address = getAddress(customerId, addressId);

        return CustomerAddressResponse.fromEntity(address);
    }

    @Transactional
    public CustomerAddressResponse update(
            UUID customerId,
            UUID addressId,
            CustomerAddressRequest request) {

        CustomerAddress address = getAddress(customerId, addressId);

        if (address.isPrimary() && !request.primary()) {
            throw new IllegalArgumentException(
                    "Defina outro endereço como principal antes de alterar este endereço");
        }

        boolean primary = request.primary();

        if (primary) {
            addressRepository
                    .clearPrimaryByCustomerIdAndAddressIdNot(
                            customerId,
                            addressId);
        } else if (!addressRepository
                .existsByCustomerIdAndPrimaryTrue(customerId)) {
            primary = true;
        }

        address.update(
                normalizePostalCode(request.postalCode()),
                request.street().trim(),
                request.number(),
                request.complement(),
                request.neighborhood(),
                request.city().trim(),
                normalizeState(request.state()),
                request.country(),
                primary);

        return CustomerAddressResponse.fromEntity(
                addressRepository.saveAndFlush(address));
    }

    private Customer getCustomer(UUID customerId) {
        return customerRepository.findById(customerId)
                .orElseThrow(() -> new NoSuchElementException(
                        "Cliente não encontrado"));
    }

    private CustomerAddress getAddress(
            UUID customerId,
            UUID addressId) {

        return addressRepository.findByIdAndCustomerId(
                addressId,
                customerId).orElseThrow(
                        () -> new NoSuchElementException(
                                "Endereço não encontrado para este cliente"));
    }

    private String normalizePostalCode(String postalCode) {
        return postalCode.replaceAll("\\D", "");
    }

    private String normalizeState(String state) {
        return state.trim().toUpperCase();
    }
}
