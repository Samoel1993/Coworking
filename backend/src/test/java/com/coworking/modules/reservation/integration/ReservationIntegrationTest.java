package com.coworking.modules.reservation.integration;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerType;
import com.coworking.modules.customer.repository.CustomerRepository;

import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceType;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceUnitRepository;

import com.coworking.modules.reservation.dto.AvailabilityRequest;
import com.coworking.modules.reservation.dto.ReservationRequest;
import com.coworking.modules.reservation.dto.ReservationResponse;
import com.coworking.modules.reservation.dto.ReservationCancellationRequest;

import com.coworking.modules.reservation.entity.Reservation;
import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.entity.ReservationPricingType;
import com.coworking.modules.reservation.repository.ReservationRepository;
import com.coworking.modules.reservation.service.ReservationService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

@Testcontainers
@ActiveProfiles("test")
@SpringBootTest
class ReservationIntegrationTest {

    @SuppressWarnings("resource")
    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("coworking_reservation_test")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void configureDatabase(
            DynamicPropertyRegistry registry) {

        registry.add(
                "spring.datasource.url",
                postgres::getJdbcUrl);

        registry.add(
                "spring.datasource.username",
                postgres::getUsername);

        registry.add(
                "spring.datasource.password",
                postgres::getPassword);
    }

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private SpaceRepository spaceRepository;

    @Autowired
    private SpaceUnitRepository spaceUnitRepository;

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    private Customer customer;
    private Space space;
    private SpaceUnit spaceUnit;

    private OffsetDateTime startAt;
    private OffsetDateTime endAt;

    @BeforeEach
    void setUp() {

        int sequence = SEQUENCE.incrementAndGet();

        customer = customerRepository.saveAndFlush(
                new Customer(
                        CustomerType.PF,
                        "Cliente Integracao " + sequence,
                        String.format("%011d", sequence),
                        null,
                        null,
                        "Cliente ficticio para testes"));

        space = spaceRepository.saveAndFlush(
                new Space(
                        "Espaco Integracao " + sequence,
                        "Espaco exclusivo para testes",
                        SpaceType.MEETING_ROOM,
                        "Ambiente de integracao"));

        spaceUnit = spaceUnitRepository.saveAndFlush(
                new SpaceUnit(
                        space,
                        "Unidade Integracao " + sequence,
                        "Unidade exclusiva para testes",
                        6,
                        new BigDecimal("100.00"),
                        new BigDecimal("500.00")));

        startAt = OffsetDateTime.now()
                .plusDays(2)
                .withNano(0);

        endAt = startAt.plusHours(2);
    }

    // ==========================================
    // METODOS AUXILIARES
    // ==========================================

    private ReservationRequest request(
            OffsetDateTime start,
            OffsetDateTime end,
            ReservationPricingType pricingType) {

        return new ReservationRequest(
                customer.getId(),
                spaceUnit.getId(),
                start,
                end,
                pricingType,
                "Reserva de integracao");
    }

    private ReservationResponse createReservation() {

        return reservationService.create(
                request(
                        startAt,
                        endAt,
                        ReservationPricingType.HOURLY));
    }

    private Reservation createEntity(
            OffsetDateTime start,
            OffsetDateTime end,
            BigDecimal unitPrice,
            BigDecimal totalAmount) {

        return new Reservation(
                customer,
                spaceUnit,
                start,
                end,
                ReservationPricingType.HOURLY,
                unitPrice,
                totalAmount,
                "Reserva direta para teste do banco");
    }

    private boolean containsSqlState(
            Throwable exception,
            String expectedState) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause instanceof SQLException sqlException
                    && expectedState.equals(
                            sqlException.getSQLState())) {

                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }

    // ==========================================
    // 1. PERSISTENCIA REAL
    // ==========================================

    @Test
    void shouldPersistReservation() {

        ReservationResponse response = createReservation();

        assertNotNull(response.id());

        Reservation persisted = reservationRepository
                .findById(response.id())
                .orElseThrow();

        assertEquals(
                ReservationStatus.PENDING,
                persisted.getStatus());

        assertEquals(
                ReservationPricingType.HOURLY,
                persisted.getPricingType());

        assertEquals(
                new BigDecimal("100.00"),
                persisted.getUnitPrice());

        assertEquals(
                new BigDecimal("200.00"),
                persisted.getTotalAmount());

        assertEquals(
                startAt.toInstant(),
                persisted.getStartAt().toInstant());

        assertEquals(
                endAt.toInstant(),
                persisted.getEndAt().toInstant());

        assertNotNull(persisted.getCreatedAt());
        assertNotNull(persisted.getUpdatedAt());
    }

    // ==========================================
    // 2. CONSULTA POR UUID
    // ==========================================

    @Test
    void shouldFindReservationById() {

        ReservationResponse created = createReservation();

        ReservationResponse found = reservationService.findById(
                created.id());

        assertEquals(created.id(), found.id());

        assertEquals(
                customer.getId(),
                found.customerId());

        assertEquals(
                space.getId(),
                found.spaceId());

        assertEquals(
                spaceUnit.getId(),
                found.spaceUnitId());

        assertEquals(
                new BigDecimal("200.00"),
                found.totalAmount());
    }

    // ==========================================
    // 3. CONSULTA POR CLIENTE
    // ==========================================

    @Test
    void shouldFindReservationsByCustomer() {

        ReservationResponse first = createReservation();

        ReservationResponse second = reservationService.create(
                request(
                        endAt,
                        endAt.plusHours(2),
                        ReservationPricingType.HOURLY));

        List<ReservationResponse> reservations = reservationService.findByCustomer(
                customer.getId());

        assertEquals(2, reservations.size());

        assertEquals(
                second.id(),
                reservations.get(0).id());

        assertEquals(
                first.id(),
                reservations.get(1).id());
    }

    // ==========================================
    // 4. CONSULTA POR UNIDADE
    // ==========================================

    @Test
    void shouldFindReservationsBySpaceUnit() {

        ReservationResponse first = createReservation();

        ReservationResponse second = reservationService.create(
                request(
                        endAt,
                        endAt.plusHours(2),
                        ReservationPricingType.HOURLY));

        List<ReservationResponse> reservations = reservationService.findBySpaceUnit(
                spaceUnit.getId());

        assertEquals(2, reservations.size());

        assertEquals(
                first.id(),
                reservations.get(0).id());

        assertEquals(
                second.id(),
                reservations.get(1).id());
    }

    // ==========================================
    // 5. CONSULTA POR PERIODO
    // ==========================================

    @Test
    void shouldFindReservationsByPeriod() {

        ReservationResponse included = createReservation();

        ReservationResponse excluded = reservationService.create(
                request(
                        startAt.plusDays(3),
                        endAt.plusDays(3),
                        ReservationPricingType.HOURLY));

        List<UUID> reservationIds = reservationService.findByPeriod(
                startAt.minusHours(1),
                endAt.plusHours(1))
                .stream()
                .map(ReservationResponse::id)
                .toList();

        assertTrue(
                reservationIds.contains(included.id()));

        assertFalse(
                reservationIds.contains(excluded.id()));
    }

    // ==========================================
    // 6. RESTRICAO DE SOBREPOSICAO
    // ==========================================

    @Test
    void shouldRejectOverlapAtDatabaseLevel() {

        ReservationResponse existing = createReservation();

        Reservation overlapping = createEntity(
                startAt.plusMinutes(30),
                endAt.plusMinutes(30),
                new BigDecimal("100.00"),
                new BigDecimal("200.00"));

        DataIntegrityViolationException exception = assertThrows(
                DataIntegrityViolationException.class,
                () -> reservationRepository
                        .saveAndFlush(overlapping));

        assertTrue(
                containsSqlState(exception, "23P01"),
                "O PostgreSQL deve rejeitar a sobreposicao");

        assertTrue(
                reservationRepository.existsById(
                        existing.id()));

        assertEquals(
                1,
                reservationService.findBySpaceUnit(
                        spaceUnit.getId()).size());
    }

    // ==========================================
    // 7. HORARIOS CONSECUTIVOS
    // ==========================================

    @Test
    void shouldAllowAdjacentReservations() {

        ReservationResponse first = createReservation();

        Reservation adjacent = createEntity(
                endAt,
                endAt.plusHours(2),
                new BigDecimal("100.00"),
                new BigDecimal("200.00"));

        Reservation second = reservationRepository.saveAndFlush(
                adjacent);

        assertNotNull(second.getId());

        assertNotEquals(
                first.id(),
                second.getId());

        assertEquals(
                first.endAt().toInstant(),
                second.getStartAt().toInstant());

        assertEquals(
                2,
                reservationService.findBySpaceUnit(
                        spaceUnit.getId()).size());
    }

    // ==========================================
    // 8. CANCELAMENTO E LIBERACAO
    // ==========================================

    @Test
    void shouldReleasePeriodAfterCancellation() {

        ReservationResponse original = createReservation();

        assertFalse(
                reservationService.checkAvailability(
                        new AvailabilityRequest(
                                spaceUnit.getId(),
                                startAt,
                                endAt,
                                null))
                        .available());

        ReservationResponse cancelled = reservationService.cancel(
                original.id(),
                new ReservationCancellationRequest(
                        "Cancelamento de integracao"));

        assertEquals(
                ReservationStatus.CANCELLED,
                cancelled.status());

        assertNotNull(cancelled.cancelledAt());

        assertTrue(
                reservationService.checkAvailability(
                        new AvailabilityRequest(
                                spaceUnit.getId(),
                                startAt,
                                endAt,
                                null))
                        .available());

        ReservationResponse replacement = createReservation();

        assertNotEquals(
                original.id(),
                replacement.id());

        ReservationResponse historical = reservationService.findById(
                original.id());

        assertEquals(
                ReservationStatus.CANCELLED,
                historical.status());

        assertEquals(
                "Cancelamento de integracao",
                historical.cancellationReason());

        assertEquals(
                new BigDecimal("200.00"),
                historical.totalAmount());

        assertEquals(
                2,
                reservationService.findBySpaceUnit(
                        spaceUnit.getId()).size());
    }

    // ==========================================
    // 9. PRESERVACAO DO PRECO CONTRATADO
    // ==========================================

    @Test
    void shouldPreserveOriginalReservationPrice() {

        ReservationResponse original = createReservation();

        spaceUnit.update(
                spaceUnit.getName(),
                spaceUnit.getDescription(),
                spaceUnit.getCapacity(),
                new BigDecimal("150.00"),
                new BigDecimal("750.00"));

        spaceUnitRepository.saveAndFlush(spaceUnit);

        ReservationResponse historical = reservationService.findById(
                original.id());

        assertEquals(
                new BigDecimal("100.00"),
                historical.unitPrice());

        assertEquals(
                new BigDecimal("200.00"),
                historical.totalAmount());

        ReservationResponse updated = reservationService.update(
                original.id(),
                request(
                        startAt,
                        startAt.plusHours(3),
                        ReservationPricingType.HOURLY));

        assertEquals(
                new BigDecimal("100.00"),
                updated.unitPrice());

        assertEquals(
                new BigDecimal("300.00"),
                updated.totalAmount());

        ReservationResponse newReservation = reservationService.create(
                request(
                        startAt.plusHours(4),
                        startAt.plusHours(6),
                        ReservationPricingType.HOURLY));

        assertEquals(
                new BigDecimal("150.00"),
                newReservation.unitPrice());

        assertEquals(
                new BigDecimal("300.00"),
                newReservation.totalAmount());
    }

    // ==========================================
    // 10. CONCLUSAO DE RESERVA
    // ==========================================

    @Test
    void shouldCompleteFinishedReservation() {

        OffsetDateTime pastStart = OffsetDateTime.now()
                .minusHours(4)
                .withNano(0);

        OffsetDateTime pastEnd = pastStart.plusHours(2);

        Reservation reservation = createEntity(
                pastStart,
                pastEnd,
                new BigDecimal("100.00"),
                new BigDecimal("200.00"));

        reservation.confirm();

        Reservation persisted = reservationRepository.saveAndFlush(
                reservation);

        ReservationResponse completed = reservationService.complete(
                persisted.getId());

        assertEquals(
                ReservationStatus.COMPLETED,
                completed.status());

        ReservationResponse reloaded = reservationService.findById(
                persisted.getId());

        assertEquals(
                ReservationStatus.COMPLETED,
                reloaded.status());

        assertEquals(
                new BigDecimal("200.00"),
                reloaded.totalAmount());
    }

    // ==========================================
    // 11. RESTRICOES DO BANCO
    // ==========================================

    @Test
    void shouldEnforceDatabaseCheckConstraints() {

        Reservation invalidPeriod = createEntity(
                endAt,
                startAt,
                new BigDecimal("100.00"),
                new BigDecimal("200.00"));

        DataIntegrityViolationException periodException = assertThrows(
                DataIntegrityViolationException.class,
                () -> reservationRepository
                        .saveAndFlush(invalidPeriod));

        assertTrue(
                containsSqlState(
                        periodException,
                        "23514"));

        Reservation invalidUnitPrice = createEntity(
                startAt,
                endAt,
                new BigDecimal("-100.00"),
                new BigDecimal("200.00"));

        DataIntegrityViolationException priceException = assertThrows(
                DataIntegrityViolationException.class,
                () -> reservationRepository
                        .saveAndFlush(invalidUnitPrice));

        assertTrue(
                containsSqlState(
                        priceException,
                        "23514"));

        Reservation invalidTotal = createEntity(
                startAt,
                endAt,
                new BigDecimal("100.00"),
                new BigDecimal("-200.00"));

        DataIntegrityViolationException totalException = assertThrows(
                DataIntegrityViolationException.class,
                () -> reservationRepository
                        .saveAndFlush(invalidTotal));

        assertTrue(
                containsSqlState(
                        totalException,
                        "23514"));

        assertTrue(
                reservationService.findBySpaceUnit(
                        spaceUnit.getId()).isEmpty());
    }
}