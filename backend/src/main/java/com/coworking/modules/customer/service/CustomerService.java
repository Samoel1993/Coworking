
package com.coworking.modules.customer.service;

import com.coworking.modules.customer.dto.CustomerRequest;
import com.coworking.modules.customer.dto.CustomerResponse;
import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerType;
import com.coworking.modules.customer.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request) {
        String document = validateAndNormalizeDocument(
                request.customerType(),
                request.documentNumber());

        if (customerRepository.existsByDocumentNumber(document)) {
            throw new IllegalStateException(
                    "Já existe um cliente cadastrado com esse documento");
        }

        Customer customer = new Customer(
                request.customerType(),
                request.fullName(),
                document,
                request.email(),
                request.phone(),
                request.notes());

        return CustomerResponse.fromEntity(
                customerRepository.save(customer));

    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findAll() {
        return customerRepository.findAllByOrderByFullNameAsc()
                .stream()
                .map(CustomerResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse findById(UUID id) {
        Customer customer = getCustomer(id);

        return CustomerResponse.fromEntity(customer);
    }

    @Transactional
    public CustomerResponse update(UUID id, CustomerRequest request) {
        Customer customer = getCustomer(id);

        String document = validateAndNormalizeDocument(
                request.customerType(),
                request.documentNumber());

        if (customerRepository.existsByDocumentNumberAndIdNot(
                document,
                id)) {
            throw new IllegalStateException(
                    "Já existe outro cliente cadastrado com esse documento");
        }

        customer.update(
                request.customerType(),
                request.fullName(),
                document,
                request.email(),
                request.phone(),
                request.notes());

        return CustomerResponse.fromEntity(
                customerRepository.saveAndFlush(customer));
    }

    @Transactional
    public CustomerResponse updateStatus(UUID id, boolean active) {
        Customer customer = getCustomer(id);

        customer.setActive(active);

        return CustomerResponse.fromEntity(
                customerRepository.saveAndFlush(customer));
    }

    private Customer getCustomer(UUID id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException(
                        "Cliente não encontrado"));
    }

    private String validateAndNormalizeDocument(
            CustomerType customerType,
            String documentNumber) {
        if (customerType == null) {
            throw new IllegalArgumentException(
                    "O tipo de cliente é obrigatório");
        }

        if (documentNumber == null) {
            throw new IllegalArgumentException(
                    "O documento é obrigatório");
        }

        String document = documentNumber.replaceAll("\\D", "");

        boolean valid = switch (customerType) {
            case PF -> isValidCpf(document);
            case PJ -> isValidCnpj(document);
        };

        if (!valid) {
            throw new IllegalArgumentException(
                    customerType == CustomerType.PF
                            ? "CPF inválido"
                            : "CNPJ inválido");
        }

        return document;
    }

    private boolean isValidCpf(String cpf) {
        if (cpf.length() != 11 || hasRepeatedDigits(cpf)) {
            return false;
        }

        int firstDigit = calculateCpfDigit(cpf, 9);
        int secondDigit = calculateCpfDigit(cpf, 10);

        return firstDigit == Character.getNumericValue(cpf.charAt(9))
                && secondDigit == Character.getNumericValue(cpf.charAt(10));
    }

    private int calculateCpfDigit(String cpf, int length) {
        int sum = 0;

        for (int i = 0; i < length; i++) {
            sum += Character.getNumericValue(cpf.charAt(i))
                    * (length + 1 - i);
        }

        int remainder = (sum * 10) % 11;

        return remainder == 10 ? 0 : remainder;
    }

    private boolean isValidCnpj(String cnpj) {
        if (cnpj.length() != 14 || hasRepeatedDigits(cnpj)) {
            return false;
        }

        int firstDigit = calculateCnpjDigit(
                cnpj.substring(0, 12),
                new int[] { 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 });

        int secondDigit = calculateCnpjDigit(
                cnpj.substring(0, 12) + firstDigit,
                new int[] { 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 });

        return firstDigit == Character.getNumericValue(cnpj.charAt(12))
                && secondDigit == Character.getNumericValue(cnpj.charAt(13));
    }

    private int calculateCnpjDigit(String value, int[] weights) {
        int sum = 0;

        for (int i = 0; i < weights.length; i++) {
            sum += Character.getNumericValue(value.charAt(i))
                    * weights[i];
        }

        int remainder = sum % 11;

        return remainder < 2 ? 0 : 11 - remainder;
    }

    private boolean hasRepeatedDigits(String document) {
        return document.chars().distinct().count() == 1;
    }
}
