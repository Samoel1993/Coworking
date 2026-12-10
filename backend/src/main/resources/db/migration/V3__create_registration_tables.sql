-- =========================================================
-- V3: Estrutura inicial dos cadastros
-- =========================================================

-- CLIENTES
CREATE TABLE customers (
    id UUID PRIMARY KEY,
    customer_type VARCHAR(2) NOT NULL CHECK (customer_type IN ('PF', 'PJ')),
    full_name VARCHAR(160) NOT NULL,
    document_number VARCHAR(14) NOT NULL,
    email VARCHAR(254),
    phone VARCHAR(30),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_customers_document UNIQUE (document_number)
);

CREATE INDEX idx_customers_name ON customers (LOWER(full_name));

CREATE INDEX idx_customers_active ON customers (active);

-- ENDEREÇOS DOS CLIENTES
CREATE TABLE customer_addresses (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES customers (id),
    postal_code VARCHAR(8) NOT NULL,
    street VARCHAR(160) NOT NULL,
    number VARCHAR(20),
    complement VARCHAR(100),
    neighborhood VARCHAR(100),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(2) NOT NULL,
    country VARCHAR(60) NOT NULL DEFAULT 'Brasil',
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_customer_addresses_customer ON customer_addresses (customer_id);

-- ESPAÇOS
CREATE TABLE spaces (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    space_type VARCHAR(30) NOT NULL CHECK (
        space_type IN (
            'OFFICE',
            'MEETING_ROOM',
            'COWORKING_AREA',
            'AUDITORIUM',
            'OTHER'
        )
    ),
    location_description VARCHAR(200),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_spaces_active ON spaces (active);

CREATE INDEX idx_spaces_type ON spaces (space_type);

-- UNIDADES RESERVÁVEIS
CREATE TABLE space_units (
    id UUID PRIMARY KEY,
    space_id UUID NOT NULL REFERENCES spaces (id),
    name VARCHAR(120) NOT NULL,
    description TEXT,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    hourly_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (hourly_price >= 0),
    daily_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (daily_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (
        status IN (
            'AVAILABLE',
            'MAINTENANCE',
            'INACTIVE'
        )
    ),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_space_units_space ON space_units (space_id);

CREATE INDEX idx_space_units_status ON space_units (status);

CREATE INDEX idx_space_units_active ON space_units (active);

-- RECURSOS
CREATE TABLE resources (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_resources_name UNIQUE (name)
);

-- RELACIONAMENTO ENTRE ESPAÇOS E RECURSOS
CREATE TABLE space_resources (
    space_id UUID NOT NULL REFERENCES spaces (id),
    resource_id UUID NOT NULL REFERENCES resources (id),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    PRIMARY KEY (space_id, resource_id)
);

-- HISTÓRICO DE PREÇOS
CREATE TABLE space_unit_price_history (
    id UUID PRIMARY KEY,
    space_unit_id UUID NOT NULL REFERENCES space_units (id),
    hourly_price NUMERIC(12, 2) NOT NULL CHECK (hourly_price >= 0),
    daily_price NUMERIC(12, 2) NOT NULL CHECK (daily_price >= 0),
    valid_from TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_price_history_dates CHECK (
        valid_until IS NULL
        OR valid_until > valid_from
    )
);

CREATE INDEX idx_price_history_unit ON space_unit_price_history (space_unit_id);

CREATE INDEX idx_price_history_validity ON space_unit_price_history (valid_from, valid_until);