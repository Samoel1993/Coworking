CREATE UNIQUE INDEX uq_space_unit_price_history_current ON space_unit_price_history (space_unit_id)
WHERE
    valid_until IS NULL;