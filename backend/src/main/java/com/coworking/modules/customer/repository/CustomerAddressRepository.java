
package com.coworking.modules.customer.repository;

import com.coworking.modules.customer.entity.CustomerAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomerAddressRepository
                extends JpaRepository<CustomerAddress, UUID> {

        List<CustomerAddress> findAllByCustomerIdOrderByPrimaryDescCreatedAtDesc(
                        UUID customerId);

        Optional<CustomerAddress> findByIdAndCustomerId(
                        UUID id,
                        UUID customerId);

        boolean existsByCustomerId(UUID customerId);

        boolean existsByCustomerIdAndPrimaryTrue(UUID customerId);

        @Modifying
        @Query("""
                        UPDATE CustomerAddress address
                        SET address.primary = false
                        WHERE address.customer.id = :customerId
                        """)
        void clearPrimaryByCustomerId(
                        @Param("customerId") UUID customerId);

        @Modifying
        @Query("""
                        UPDATE CustomerAddress address
                        SET address.primary = false
                        WHERE address.customer.id = :customerId
                        AND address.id <> :addressId
                        """)
        void clearPrimaryByCustomerIdAndAddressIdNot(
                        @Param("customerId") UUID customerId,
                        @Param("addressId") UUID addressId);
}
