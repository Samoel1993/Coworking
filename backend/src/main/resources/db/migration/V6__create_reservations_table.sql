-- =========================================================
-- V6: Estrutura de reservas e controle de disponibilidade
-- =========================================================


CREATE TABLE reservations (
    id UUID PRIMARY KEY,

    customer_id UUID NOT NULL,

    space_unit_id UUID NOT NULL,

    start_at TIMESTAMPTZ NOT NULL,

    end_at TIMESTAMPTZ NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    pricing_type VARCHAR(20) NOT NULL,

    unit_price NUMERIC(12, 2) NOT NULL,

    total_amount NUMERIC(12, 2) NOT NULL,

    notes TEXT,

    cancellation_reason TEXT,

    cancelled_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

-- Chaves estrangeiras

CONSTRAINT fk_reservations_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
CONSTRAINT fk_reservations_space_unit FOREIGN KEY (space_unit_id) REFERENCES space_units (id),

-- Validação do período

CONSTRAINT chk_reservations_period CHECK (end_at > start_at),

-- Situações permitidas

CONSTRAINT chk_reservations_status CHECK (
    status IN (
        'PENDING',
        'CONFIRMED',
        'COMPLETED',
        'CANCELLED'
    )
),

-- Tipos de cobrança

CONSTRAINT chk_reservations_pricing_type CHECK (
    pricing_type IN ('HOURLY', 'DAILY')
),

-- Validação dos valores monetários

CONSTRAINT chk_reservations_unit_price CHECK (unit_price >= 0),
CONSTRAINT chk_reservations_total_amount CHECK (total_amount >= 0),

-- Consistência do cancelamento

CONSTRAINT chk_reservations_cancellation CHECK (
    (
        status = 'CANCELLED'
        AND cancelled_at IS NOT NULL
        AND cancellation_reason IS NOT NULL
        AND LENGTH(TRIM(cancellation_reason)) > 0
    )
    OR (
        status <> 'CANCELLED'
        AND cancelled_at IS NULL
        AND cancellation_reason IS NULL
    )
),

-- Impede sobreposição de reservas da mesma unidade

CONSTRAINT ex_reservations_no_overlap
        EXCLUDE USING GIST (
            space_unit_id WITH =,
            TSTZRANGE(start_at, end_at, '[)') WITH &&
        )
        WHERE (status <> 'CANCELLED')
);

-- =========================================================
-- Índices
-- =========================================================

CREATE INDEX idx_reservations_customer ON reservations (customer_id);

CREATE INDEX idx_reservations_space_unit ON reservations (space_unit_id);

CREATE INDEX idx_reservations_status ON reservations (status);

CREATE INDEX idx_reservations_start_at ON reservations (start_at);

CREATE INDEX idx_reservations_end_at ON reservations (end_at);

CREATE INDEX idx_reservations_unit_period ON reservations (
    space_unit_id,
    start_at,
    end_at
);