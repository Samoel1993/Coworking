package com.coworking.modules.customer.repository;

import com.coworking.modules.customer.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    boolean existsByDocumentNumber(String documentNumber);

    boolean existsByDocumentNumberAndIdNot(
            String documentNumber,
            UUID id);

    Optional<Customer> findByDocumentNumber(String documentNumber);

    List<Customer> findAllByOrderByFullNameAsc();
}