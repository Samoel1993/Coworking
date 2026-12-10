package com.coworking.modules.reservation.concurrency;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerType;
import com.coworking.modules.customer.repository.CustomerRepository;

import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceType;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceUnitRepository;

import com.coworking.modules.reservation.dto.ReservationRequest;
import com.coworking.modules.reservation.dto.ReservationResponse;
import com.coworking.modules.reservation.dto.ReservationCancellationRequest;

import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.entity.ReservationPricingType;
import com.coworking.modules.reservation.service.ReservationService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.ExecutionException;

import static org.junit.jupiter.api.Assertions.*;

@Testcontainers
@ActiveProfiles("test")
@SpringBootTest
class ReservationConcurrencyTest {

        @SuppressWarnings("resource")
        @Container
        static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
                        .withDatabaseName("coworking_concurrency_test")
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
        private CustomerRepository customerRepository;

        @Autowired
        private SpaceRepository spaceRepository;

        @Autowired
        private SpaceUnitRepository spaceUnitRepository;

        @Autowired
        private PlatformTransactionManager transactionManager;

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
                                                "Cliente Concorrencia " + sequence,
                                                String.format("%011d", sequence),
                                                null,
                                                null,
                                                "Cliente ficticio"));

                space = spaceRepository.saveAndFlush(
                                new Space(
                                                "Espaco Concorrencia " + sequence,
                                                "Espaco para testes concorrentes",
                                                SpaceType.MEETING_ROOM,
                                                "Ambiente de testes"));

                spaceUnit = createUnit(
                                "Unidade Concorrencia " + sequence);

                startAt = OffsetDateTime.now()
                                .plusDays(2)
                                .withNano(0);

                endAt = startAt.plusHours(2);
        }

        // ==========================================
        // METODOS AUXILIARES
        // ==========================================

        private SpaceUnit createUnit(String name) {

                return spaceUnitRepository.saveAndFlush(
                                new SpaceUnit(
                                                space,
                                                name,
                                                "Unidade para testes concorrentes",
                                                6,
                                                new BigDecimal("100.00"),
                                                new BigDecimal("500.00")));
        }

        private ReservationRequest request(
                        UUID unitId,
                        OffsetDateTime start,
                        OffsetDateTime end) {

                return new ReservationRequest(
                                customer.getId(),
                                unitId,
                                start,
                                end,
                                ReservationPricingType.HOURLY,
                                "Teste de concorrencia");
        }

        private ReservationResponse createReservation() {

                return reservationService.create(
                                request(
                                                spaceUnit.getId(),
                                                startAt,
                                                endAt));
        }

        // ==========================================
        // RESULTADO DE CADA OPERACAO
        // ==========================================

        private record OperationResult(
                        ReservationResponse response,
                        Exception exception) {

                boolean successful() {
                        return response != null && exception == null;
                }
        }

        // ==========================================
        // EXECUCAO CONCORRENTE
        // ==========================================

        private OperationResult executeOperation(
                        Callable<ReservationResponse> operation,
                        CountDownLatch readyLatch,
                        CountDownLatch startLatch)
                        throws Exception {

                readyLatch.countDown();

                if (!startLatch.await(10, TimeUnit.SECONDS)) {

                        throw new TimeoutException(
                                        "Tempo limite aguardando inicio");
                }

                try {

                        return new OperationResult(
                                        operation.call(),
                                        null);

                } catch (Exception exception) {

                        return new OperationResult(
                                        null,
                                        exception);
                }
        }

        private List<OperationResult> executeConcurrently(
                        Callable<ReservationResponse> firstOperation,
                        Callable<ReservationResponse> secondOperation)
                        throws Exception {

                ExecutorService executor = Executors.newFixedThreadPool(2);

                CountDownLatch readyLatch = new CountDownLatch(2);

                CountDownLatch startLatch = new CountDownLatch(1);

                try {

                        Future<OperationResult> firstFuture = executor.submit(
                                        () -> executeOperation(
                                                        firstOperation,
                                                        readyLatch,
                                                        startLatch));

                        Future<OperationResult> secondFuture = executor.submit(
                                        () -> executeOperation(
                                                        secondOperation,
                                                        readyLatch,
                                                        startLatch));

                        assertTrue(
                                        readyLatch.await(
                                                        10,
                                                        TimeUnit.SECONDS),
                                        "As duas threads devem estar prontas");

                        startLatch.countDown();

                        OperationResult firstResult = firstFuture.get(
                                        30,
                                        TimeUnit.SECONDS);

                        OperationResult secondResult = secondFuture.get(
                                        30,
                                        TimeUnit.SECONDS);

                        return List.of(
                                        firstResult,
                                        secondResult);

                } finally {

                        startLatch.countDown();

                        executor.shutdownNow();

                        assertTrue(
                                        executor.awaitTermination(
                                                        10,
                                                        TimeUnit.SECONDS),
                                        "As threads devem ser encerradas");
                }
        }

        private void assertOneSuccessAndOneConflict(
                        List<OperationResult> results) {

                long successful = results.stream()
                                .filter(OperationResult::successful)
                                .count();

                long failed = results.stream()
                                .filter(result -> !result.successful())
                                .count();

                assertEquals(
                                1,
                                successful,
                                () -> "Resultados: " + results);

                assertEquals(1, failed);

                OperationResult rejected = results.stream()
                                .filter(result -> !result.successful())
                                .findFirst()
                                .orElseThrow();

                assertNotNull(rejected.exception());

                assertInstanceOf(
                                IllegalStateException.class,
                                rejected.exception(),
                                () -> "Excecao inesperada: "
                                                + rejected.exception());
        }

        private void assertBothSuccessful(
                        List<OperationResult> results) {

                assertEquals(
                                2,
                                results.stream()
                                                .filter(OperationResult::successful)
                                                .count(),
                                () -> "Resultados: " + results);
        }

        // ==========================================
        // 1. MESMO HORARIO E MESMA UNIDADE
        // ==========================================

        @Test
        void shouldPreventConcurrentDuplicateReservations()
                        throws Exception {

                ReservationRequest firstRequest = request(
                                spaceUnit.getId(),
                                startAt,
                                endAt);

                ReservationRequest secondRequest = request(
                                spaceUnit.getId(),
                                startAt,
                                endAt);

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.create(
                                                firstRequest),
                                () -> reservationService.create(
                                                secondRequest));

                assertOneSuccessAndOneConflict(results);

                List<ReservationResponse> persisted = reservationService.findBySpaceUnit(
                                spaceUnit.getId());

                assertEquals(1, persisted.size());

                assertEquals(
                                ReservationStatus.PENDING,
                                persisted.get(0).status());

                assertEquals(
                                new BigDecimal("200.00"),
                                persisted.get(0).totalAmount());
        }

        // ==========================================
        // 2. SOBREPOSICAO PARCIAL
        // ==========================================

        @Test
        void shouldPreventConcurrentPartialOverlap()
                        throws Exception {

                ReservationRequest firstRequest = request(
                                spaceUnit.getId(),
                                startAt,
                                endAt);

                ReservationRequest secondRequest = request(
                                spaceUnit.getId(),
                                startAt.plusHours(1),
                                endAt.plusHours(1));

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.create(
                                                firstRequest),
                                () -> reservationService.create(
                                                secondRequest));

                assertOneSuccessAndOneConflict(results);

                assertEquals(
                                1,
                                reservationService.findBySpaceUnit(
                                                spaceUnit.getId()).size());
        }

        // ==========================================
        // 3. HORARIOS CONSECUTIVOS
        // ==========================================

        @Test
        void shouldAllowConcurrentAdjacentReservations()
                        throws Exception {

                ReservationRequest firstRequest = request(
                                spaceUnit.getId(),
                                startAt,
                                endAt);

                ReservationRequest secondRequest = request(
                                spaceUnit.getId(),
                                endAt,
                                endAt.plusHours(2));

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.create(
                                                firstRequest),
                                () -> reservationService.create(
                                                secondRequest));

                assertBothSuccessful(results);

                List<ReservationResponse> persisted = reservationService.findBySpaceUnit(
                                spaceUnit.getId());

                assertEquals(2, persisted.size());

                assertEquals(
                                persisted.get(0).endAt().toInstant(),
                                persisted.get(1).startAt().toInstant());
        }

        // ==========================================
        // 4. UNIDADES DIFERENTES
        // ==========================================

        @Test
        void shouldAllowConcurrentReservationsForDifferentUnits()
                        throws Exception {

                SpaceUnit secondUnit = createUnit("Segunda Unidade Concorrente");

                ReservationRequest firstRequest = request(
                                spaceUnit.getId(),
                                startAt,
                                endAt);

                ReservationRequest secondRequest = request(
                                secondUnit.getId(),
                                startAt,
                                endAt);

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.create(
                                                firstRequest),
                                () -> reservationService.create(
                                                secondRequest));

                assertBothSuccessful(results);

                assertEquals(
                                1,
                                reservationService.findBySpaceUnit(
                                                spaceUnit.getId()).size());

                assertEquals(
                                1,
                                reservationService.findBySpaceUnit(
                                                secondUnit.getId()).size());
        }

        // ==========================================
        // 5. CONFIRMACAO SIMULTANEA
        // ==========================================

        @Test
        void shouldPreventConcurrentDuplicateConfirmation()
                        throws Exception {

                ReservationResponse reservation = createReservation();

                UUID reservationId = reservation.id();

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.confirm(
                                                reservationId),
                                () -> reservationService.confirm(
                                                reservationId));

                assertOneSuccessAndOneConflict(results);

                ReservationResponse persisted = reservationService.findById(
                                reservationId);

                assertEquals(
                                ReservationStatus.CONFIRMED,
                                persisted.status());

                assertEquals(
                                new BigDecimal("200.00"),
                                persisted.totalAmount());
        }

        // ==========================================
        // 6. CANCELAMENTO SIMULTANEO
        // ==========================================

        @Test
        void shouldPreventConcurrentDuplicateCancellation()
                        throws Exception {

                ReservationResponse reservation = createReservation();

                UUID reservationId = reservation.id();

                ReservationCancellationRequest firstRequest = new ReservationCancellationRequest(
                                "Primeiro cancelamento");

                ReservationCancellationRequest secondRequest = new ReservationCancellationRequest(
                                "Segundo cancelamento");

                List<OperationResult> results = executeConcurrently(
                                () -> reservationService.cancel(
                                                reservationId,
                                                firstRequest),
                                () -> reservationService.cancel(
                                                reservationId,
                                                secondRequest));

                assertOneSuccessAndOneConflict(results);

                ReservationResponse persisted = reservationService.findById(
                                reservationId);

                OperationResult successful = results.stream()
                                .filter(OperationResult::successful)
                                .findFirst()
                                .orElseThrow();

                assertEquals(
                                ReservationStatus.CANCELLED,
                                persisted.status());

                assertNotNull(persisted.cancelledAt());

                assertEquals(
                                successful.response().cancellationReason(),
                                persisted.cancellationReason());

                assertEquals(
                                new BigDecimal("200.00"),
                                persisted.totalAmount());

                ReservationResponse replacement = createReservation();

                assertNotEquals(
                                reservationId,
                                replacement.id());

                assertEquals(
                                ReservationStatus.PENDING,
                                replacement.status());
        }

        // ==========================================
        // 7. BLOQUEIO PESSIMISTA CONTROLADO
        // ==========================================

        @Test
        void shouldWaitForUnitLockAndRejectOverlapAfterCommit()
                        throws Exception {

                UUID unitId = spaceUnit.getId();

                ReservationRequest reservationRequest = request(
                                unitId,
                                startAt,
                                endAt);

                TransactionTemplate transactionTemplate = new TransactionTemplate(transactionManager);

                ExecutorService executor = Executors.newFixedThreadPool(2);

                CountDownLatch firstTransactionReady = new CountDownLatch(1);

                CountDownLatch secondTransactionStarted = new CountDownLatch(1);

                CountDownLatch allowFirstCommit = new CountDownLatch(1);

                try {

                        Future<ReservationResponse> firstFuture = executor
                                        .submit(() -> transactionTemplate.execute(status -> {

                                                spaceUnitRepository
                                                                .findByIdForUpdate(unitId)
                                                                .orElseThrow();

                                                ReservationResponse response = reservationService.create(
                                                                reservationRequest);

                                                firstTransactionReady.countDown();

                                                awaitLatch(
                                                                allowFirstCommit,
                                                                "Liberacao do primeiro commit");

                                                return response;
                                        }));

                        assertTrue(
                                        firstTransactionReady.await(
                                                        10,
                                                        TimeUnit.SECONDS),
                                        "A primeira transacao deve criar a reserva");

                        Future<ReservationResponse> secondFuture = executor.submit(() -> {

                                secondTransactionStarted.countDown();

                                return reservationService.create(
                                                reservationRequest);
                        });

                        assertTrue(
                                        secondTransactionStarted.await(
                                                        10,
                                                        TimeUnit.SECONDS),
                                        "A segunda transacao deve iniciar");

                        assertThrows(
                                        TimeoutException.class,
                                        () -> secondFuture.get(
                                                        500,
                                                        TimeUnit.MILLISECONDS),
                                        "A segunda operacao deve aguardar o bloqueio");

                        assertFalse(
                                        firstFuture.isDone(),
                                        "A primeira transacao ainda nao deve finalizar");

                        allowFirstCommit.countDown();

                        ReservationResponse firstResponse = firstFuture.get(
                                        30,
                                        TimeUnit.SECONDS);

                        assertNotNull(firstResponse);

                        ExecutionException secondException = assertThrows(
                                        ExecutionException.class,
                                        () -> secondFuture.get(
                                                        30,
                                                        TimeUnit.SECONDS));

                        IllegalStateException conflict = assertInstanceOf(
                                        IllegalStateException.class,
                                        secondException.getCause());

                        assertEquals(
                                        "Já existe uma reserva para o período informado",
                                        conflict.getMessage());

                        List<ReservationResponse> persisted = reservationService.findBySpaceUnit(unitId);

                        assertEquals(1, persisted.size());

                        assertEquals(
                                        firstResponse.id(),
                                        persisted.get(0).id());

                        assertEquals(
                                        ReservationStatus.PENDING,
                                        persisted.get(0).status());

                        assertEquals(
                                        new BigDecimal("200.00"),
                                        persisted.get(0).totalAmount());

                } finally {

                        allowFirstCommit.countDown();

                        executor.shutdownNow();

                        assertTrue(
                                        executor.awaitTermination(
                                                        10,
                                                        TimeUnit.SECONDS),
                                        "As threads devem ser encerradas");
                }
        }

        private void awaitLatch(
                        CountDownLatch latch,
                        String description) {

                try {

                        if (!latch.await(15, TimeUnit.SECONDS)) {

                                throw new IllegalStateException(
                                                "Tempo limite: " + description);
                        }

                } catch (InterruptedException exception) {

                        Thread.currentThread().interrupt();

                        throw new IllegalStateException(
                                        "Thread interrompida: " + description,
                                        exception);
                }
        }
}