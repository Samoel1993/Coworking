CREATE UNIQUE INDEX uq_customer_addresses_one_primary_per_customer
    ON customer_addresses (customer_id)
    WHERE is_primary = TRUE;