package com.coworking.modules.reservation.service;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.repository.CustomerRepository;

import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.entity.SpaceUnitStatus;
import com.coworking.modules.space.repository.SpaceUnitRepository;

import com.coworking.modules.reservation.dto.AvailabilityRequest;
import com.coworking.modules.reservation.dto.AvailabilityResponse;
import com.coworking.modules.reservation.dto.ReservationRequest;
import com.coworking.modules.reservation.dto.ReservationResponse;
import com.coworking.modules.reservation.dto.ReservationCancellationRequest;

import com.coworking.modules.reservation.entity.Reservation;
import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.entity.ReservationPricingType;
import com.coworking.modules.reservation.repository.ReservationRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.InOrder;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServiceTest {

        @Mock
        private ReservationRepository reservationRepository;

        @Mock
        private CustomerRepository customerRepository;

        @Mock
        private SpaceUnitRepository spaceUnitRepository;

        @Mock
        private Customer customer;

        @Mock
        private Space space;

        @Mock
        private SpaceUnit spaceUnit;

        @InjectMocks
        private ReservationService reservationService;

        private UUID customerId;
        private UUID spaceId;
        private UUID spaceUnitId;
        private UUID reservationId;

        private OffsetDateTime startAt;
        private OffsetDateTime endAt;

        @BeforeEach
        void setUp() {

                customerId = UUID.randomUUID();
                spaceId = UUID.randomUUID();
                spaceUnitId = UUID.randomUUID();
                reservationId = UUID.randomUUID();

                startAt = OffsetDateTime.now()
                                .plusDays(2)
                                .withNano(0);

                endAt = startAt.plusHours(2);
        }

        // ==========================================
        // MÉTODOS AUXILIARES
        // ==========================================

        private void mockCustomerLookup() {

                when(customerRepository.findById(customerId))
                                .thenReturn(Optional.of(customer));
        }

        private void mockUnitLookup() {

                when(spaceUnitRepository.findById(spaceUnitId))
                                .thenReturn(Optional.of(spaceUnit));
        }

        private void mockUnitLookupForUpdate() {

                when(spaceUnitRepository.findByIdForUpdate(spaceUnitId))
                                .thenReturn(Optional.of(spaceUnit));
        }

        private void mockActiveCustomer() {

                when(customer.isActive()).thenReturn(true);
        }

        private void mockAvailableUnit() {

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.isActive()).thenReturn(true);

                when(spaceUnit.isActive()).thenReturn(true);

                when(spaceUnit.getStatus())
                                .thenReturn(SpaceUnitStatus.AVAILABLE);

                when(spaceUnit.getId()).thenReturn(spaceUnitId);
        }

        private void mockResponseMapping() {

                when(customer.getId()).thenReturn(customerId);

                when(customer.getFullName())
                                .thenReturn("Cliente Teste");

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.getId()).thenReturn(spaceId);

                when(space.getName()).thenReturn("Espaço Teste");

                when(spaceUnit.getId()).thenReturn(spaceUnitId);

                when(spaceUnit.getName()).thenReturn("Unidade Teste");
        }

        private void mockValidRegistration() {

                mockCustomerLookup();
                mockUnitLookupForUpdate();
                mockActiveCustomer();
                mockAvailableUnit();
        }

        private void mockSave() {

                when(reservationRepository.saveAndFlush(
                                any(Reservation.class)))
                                .thenAnswer(invocation -> {

                                        Reservation reservation = invocation.getArgument(0);

                                        ReflectionTestUtils.setField(
                                                        reservation,
                                                        "id",
                                                        reservationId);

                                        return reservation;
                                });
        }

        private ReservationRequest request(
                        OffsetDateTime start,
                        OffsetDateTime end,
                        ReservationPricingType pricingType) {

                return new ReservationRequest(
                                customerId,
                                spaceUnitId,
                                start,
                                end,
                                pricingType,
                                "Reserva de teste");
        }

        private Reservation createReservationEntity(
                        OffsetDateTime start,
                        OffsetDateTime end) {

                Reservation reservation = new Reservation(
                                customer,
                                spaceUnit,
                                start,
                                end,
                                ReservationPricingType.HOURLY,
                                new BigDecimal("100.00"),
                                new BigDecimal("200.00"),
                                "Reserva de teste");

                ReflectionTestUtils.setField(
                                reservation,
                                "id",
                                reservationId);

                return reservation;
        }

        private void mockReservationForUpdate(
                        Reservation reservation) {

                when(reservationRepository.findByIdForUpdate(
                                reservationId))
                                .thenReturn(Optional.of(reservation));
        }

        // ==========================================
        // CÁLCULOS FINANCEIROS
        // ==========================================

        @ParameterizedTest
        @CsvSource({
                        "30, 50.00",
                        "90, 150.00",
                        "180, 300.00",
                        "1, 1.67",
                        "10, 16.67",
                        "20, 33.33"
        })
        void shouldCalculateHourlyPrice(
                        long minutes,
                        String expectedAmount) {

                mockValidRegistration();
                mockResponseMapping();
                mockSave();

                when(spaceUnit.getHourlyPrice())
                                .thenReturn(new BigDecimal("100.00"));

                ReservationResponse response = reservationService.create(
                                request(
                                                startAt,
                                                startAt.plusMinutes(minutes),
                                                ReservationPricingType.HOURLY));

                assertEquals(
                                new BigDecimal(expectedAmount),
                                response.totalAmount());

                assertEquals(
                                new BigDecimal("100.00"),
                                response.unitPrice());

                assertEquals(
                                ReservationStatus.PENDING,
                                response.status());

                assertEquals(reservationId, response.id());

                verify(reservationRepository)
                                .saveAndFlush(any(Reservation.class));
        }

        @ParameterizedTest
        @CsvSource({
                        "8, 500.00",
                        "24, 500.00",
                        "25, 1000.00",
                        "48, 1000.00",
                        "49, 1500.00"
        })
        void shouldCalculateDailyPrice(
                        long hours,
                        String expectedAmount) {

                mockValidRegistration();
                mockResponseMapping();
                mockSave();

                when(spaceUnit.getDailyPrice())
                                .thenReturn(new BigDecimal("500.00"));

                ReservationResponse response = reservationService.create(
                                request(
                                                startAt,
                                                startAt.plusHours(hours),
                                                ReservationPricingType.DAILY));

                assertEquals(
                                new BigDecimal(expectedAmount),
                                response.totalAmount());

                assertEquals(
                                new BigDecimal("500.00"),
                                response.unitPrice());

                assertEquals(
                                ReservationPricingType.DAILY,
                                response.pricingType());
        }

        // ==========================================
        // VALIDAÇÃO DE PERÍODOS
        // ==========================================

        @Test
        void shouldRejectInvalidPeriod() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                startAt.minusHours(1),
                                                                ReservationPricingType.HOURLY)));

                verifyNoInteractions(reservationRepository);
        }

        @Test
        void shouldRejectEqualStartAndEnd() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                startAt,
                                                                ReservationPricingType.HOURLY)));

                verifyNoInteractions(reservationRepository);
        }

        @Test
        void shouldRejectPastReservation() {

                OffsetDateTime past = OffsetDateTime.now().minusDays(2);

                assertThrows(
                                IllegalArgumentException.class,
                                () -> reservationService.create(
                                                request(
                                                                past,
                                                                past.plusHours(2),
                                                                ReservationPricingType.HOURLY)));

                verifyNoInteractions(reservationRepository);
        }

        // ==========================================
        // VALIDAÇÃO DE CADASTROS
        // ==========================================

        @Test
        void shouldRejectInactiveCustomer() {

                mockCustomerLookup();
                mockUnitLookupForUpdate();

                when(customer.isActive()).thenReturn(false);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectInactiveSpace() {

                mockCustomerLookup();
                mockUnitLookupForUpdate();
                mockActiveCustomer();

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.isActive()).thenReturn(false);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectInactiveUnit() {

                mockCustomerLookup();
                mockUnitLookupForUpdate();
                mockActiveCustomer();

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.isActive()).thenReturn(true);

                when(spaceUnit.isActive()).thenReturn(false);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectUnitUnderMaintenance() {

                mockCustomerLookup();
                mockUnitLookupForUpdate();
                mockActiveCustomer();

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.isActive()).thenReturn(true);

                when(spaceUnit.isActive()).thenReturn(true);

                when(spaceUnit.getStatus())
                                .thenReturn(SpaceUnitStatus.MAINTENANCE);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectMissingCustomer() {

                when(customerRepository.findById(customerId))
                                .thenReturn(Optional.empty());

                assertThrows(
                                NoSuchElementException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verifyNoInteractions(reservationRepository);
        }

        @Test
        void shouldRejectMissingUnit() {

                mockCustomerLookup();

                when(spaceUnitRepository.findByIdForUpdate(spaceUnitId))
                                .thenReturn(Optional.empty());

                assertThrows(
                                NoSuchElementException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verifyNoInteractions(reservationRepository);
        }

        // ==========================================
        // CONFLITOS DE HORÁRIOS
        // ==========================================

        @Test
        void shouldRejectOverlappingReservation() {

                mockValidRegistration();

                when(reservationRepository
                                .existsOverlappingReservation(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED))
                                .thenReturn(true);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldHandleDatabaseExclusionViolation() {

                mockValidRegistration();

                when(spaceUnit.getHourlyPrice())
                                .thenReturn(new BigDecimal("100.00"));

                SQLException sqlException = new SQLException(
                                "Exclusion constraint violation",
                                "23P01");

                when(reservationRepository.saveAndFlush(
                                any(Reservation.class)))
                                .thenThrow(
                                                new DataIntegrityViolationException(
                                                                "Conflito no banco",
                                                                sqlException));

                IllegalStateException exception = assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.create(
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                assertEquals(
                                "Já existe uma reserva para o período informado",
                                exception.getMessage());
        }

        // ==========================================
        // ATUALIZAÇÃO
        // ==========================================

        @Test
        void shouldUpdatePendingReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);
                mockValidRegistration();
                mockResponseMapping();
                mockSave();

                OffsetDateTime newEndAt = startAt.plusHours(3);

                ReservationResponse response = reservationService.update(
                                reservationId,
                                request(
                                                startAt,
                                                newEndAt,
                                                ReservationPricingType.HOURLY));

                assertEquals(
                                new BigDecimal("300.00"),
                                response.totalAmount());

                assertEquals(
                                ReservationStatus.PENDING,
                                response.status());

                assertEquals(newEndAt, response.endAt());

                verify(reservationRepository)
                                .existsOverlappingReservationExcludingId(
                                                spaceUnitId,
                                                reservationId,
                                                startAt,
                                                newEndAt,
                                                ReservationStatus.CANCELLED);
        }

        @Test
        void shouldRejectUpdateOfConfirmedReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                reservation.confirm();

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.update(
                                                reservationId,
                                                request(
                                                                startAt,
                                                                endAt,
                                                                ReservationPricingType.HOURLY)));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        // ==========================================
        // CONFIRMAÇÃO
        // ==========================================

        @Test
        void shouldConfirmPendingReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);
                mockUnitLookupForUpdate();
                mockActiveCustomer();
                mockAvailableUnit();
                mockResponseMapping();
                mockSave();

                ReservationResponse response = reservationService.confirm(reservationId);

                assertEquals(
                                ReservationStatus.CONFIRMED,
                                response.status());

                verify(reservationRepository)
                                .findByIdForUpdate(reservationId);

                verify(spaceUnitRepository)
                                .findByIdForUpdate(spaceUnitId);
        }

        @Test
        void shouldRejectDuplicateConfirmation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                reservation.confirm();

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.confirm(reservationId));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        // ==========================================
        // CONCLUSÃO
        // ==========================================

        @Test
        void shouldCompleteFinishedReservation() {

                OffsetDateTime pastStart = OffsetDateTime.now().minusHours(4);

                OffsetDateTime pastEnd = pastStart.plusHours(2);

                Reservation reservation = createReservationEntity(pastStart, pastEnd);

                reservation.confirm();

                mockReservationForUpdate(reservation);
                mockResponseMapping();
                mockSave();

                ReservationResponse response = reservationService.complete(reservationId);

                assertEquals(
                                ReservationStatus.COMPLETED,
                                response.status());
        }

        @Test
        void shouldRejectCompletionBeforeEnd() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                reservation.confirm();

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.complete(reservationId));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectCompletionOfPendingReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.complete(reservationId));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        // ==========================================
        // CANCELAMENTO
        // ==========================================

        @Test
        void shouldCancelPendingReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);
                mockResponseMapping();
                mockSave();

                ReservationResponse response = reservationService.cancel(
                                reservationId,
                                new ReservationCancellationRequest(
                                                "Cancelamento de teste"));

                assertEquals(
                                ReservationStatus.CANCELLED,
                                response.status());

                assertEquals(
                                "Cancelamento de teste",
                                response.cancellationReason());

                assertNotNull(response.cancelledAt());

                assertEquals(
                                new BigDecimal("200.00"),
                                response.totalAmount());
        }

        @Test
        void shouldCancelConfirmedReservation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                reservation.confirm();

                mockReservationForUpdate(reservation);
                mockResponseMapping();
                mockSave();

                ReservationResponse response = reservationService.cancel(
                                reservationId,
                                new ReservationCancellationRequest(
                                                "Cancelamento de teste"));

                assertEquals(
                                ReservationStatus.CANCELLED,
                                response.status());
        }

        @Test
        void shouldRejectCancellationWithoutReason() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalArgumentException.class,
                                () -> reservationService.cancel(
                                                reservationId,
                                                new ReservationCancellationRequest(" ")));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldRejectDuplicateCancellation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                reservation.cancel("Primeiro cancelamento");

                mockReservationForUpdate(reservation);

                assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.cancel(
                                                reservationId,
                                                new ReservationCancellationRequest(
                                                                "Segundo cancelamento")));

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }

        // ==========================================
        // DISPONIBILIDADE
        // ==========================================

        @Test
        void shouldReturnAvailableUnit() {

                mockUnitLookup();
                mockAvailableUnit();

                when(spaceUnit.getName())
                                .thenReturn("Unidade Teste");

                AvailabilityResponse response = reservationService.checkAvailability(
                                new AvailabilityRequest(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                null));

                assertTrue(response.available());
        }

        @Test
        void shouldReturnUnavailableForOverlappingPeriod() {

                mockUnitLookup();
                mockAvailableUnit();

                when(spaceUnit.getName())
                                .thenReturn("Unidade Teste");

                when(reservationRepository
                                .existsOverlappingReservation(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED))
                                .thenReturn(true);

                AvailabilityResponse response = reservationService.checkAvailability(
                                new AvailabilityRequest(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                null));

                assertFalse(response.available());
        }

        @Test
        void shouldReturnUnavailableForInactiveUnit() {

                mockUnitLookup();

                when(spaceUnit.getSpace()).thenReturn(space);

                when(space.isActive()).thenReturn(true);

                when(spaceUnit.isActive()).thenReturn(false);

                when(spaceUnit.getId()).thenReturn(spaceUnitId);

                when(spaceUnit.getName())
                                .thenReturn("Unidade Teste");

                AvailabilityResponse response = reservationService.checkAvailability(
                                new AvailabilityRequest(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                null));

                assertFalse(response.available());

                verifyNoInteractions(reservationRepository);
        }
        // ==========================================
        // ORDEM DOS BLOQUEIOS
        // ==========================================

        @Test
        void shouldLockUnitBeforeCheckingAvailability() {

                mockValidRegistration();
                mockResponseMapping();
                mockSave();

                when(spaceUnit.getHourlyPrice())
                                .thenReturn(new BigDecimal("100.00"));

                reservationService.create(
                                request(
                                                startAt,
                                                endAt,
                                                ReservationPricingType.HOURLY));

                InOrder order = inOrder(
                                spaceUnitRepository,
                                reservationRepository);

                order.verify(spaceUnitRepository)
                                .findByIdForUpdate(spaceUnitId);

                order.verify(reservationRepository)
                                .existsOverlappingReservation(
                                                spaceUnitId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED);

                order.verify(reservationRepository)
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldLockReservationBeforeUnitOnConfirmation() {

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);
                mockUnitLookupForUpdate();
                mockActiveCustomer();
                mockAvailableUnit();
                mockResponseMapping();
                mockSave();

                reservationService.confirm(reservationId);

                InOrder order = inOrder(
                                reservationRepository,
                                spaceUnitRepository);

                order.verify(reservationRepository)
                                .findByIdForUpdate(reservationId);

                order.verify(spaceUnitRepository)
                                .findByIdForUpdate(spaceUnitId);

                order.verify(reservationRepository)
                                .existsOverlappingReservationExcludingId(
                                                spaceUnitId,
                                                reservationId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED);

                order.verify(reservationRepository)
                                .saveAndFlush(any(Reservation.class));
        }

        @Test
        void shouldLockCurrentUnitFirstWhenItsIdIsLower() {

                UUID currentUnitId = new UUID(0L, 1L);
                UUID targetUnitId = new UUID(0L, 2L);

                assertTransferLockOrder(
                                currentUnitId,
                                targetUnitId,
                                currentUnitId,
                                targetUnitId);
        }

        @Test
        void shouldLockTargetUnitFirstWhenItsIdIsLower() {

                UUID currentUnitId = new UUID(0L, 2L);
                UUID targetUnitId = new UUID(0L, 1L);

                assertTransferLockOrder(
                                currentUnitId,
                                targetUnitId,
                                targetUnitId,
                                currentUnitId);
        }

        private void assertTransferLockOrder(
                        UUID currentUnitId,
                        UUID targetUnitId,
                        UUID firstLockId,
                        UUID secondLockId) {

                SpaceUnit targetUnit = mock(SpaceUnit.class);

                Reservation reservation = createReservationEntity(startAt, endAt);

                mockReservationForUpdate(reservation);
                mockCustomerLookup();
                mockActiveCustomer();

                when(spaceUnit.getId())
                                .thenReturn(currentUnitId);

                when(spaceUnitRepository.findByIdForUpdate(currentUnitId))
                                .thenReturn(Optional.of(spaceUnit));

                when(spaceUnitRepository.findByIdForUpdate(targetUnitId))
                                .thenReturn(Optional.of(targetUnit));

                when(targetUnit.getId())
                                .thenReturn(targetUnitId);

                when(targetUnit.getSpace())
                                .thenReturn(space);

                when(space.isActive())
                                .thenReturn(true);

                when(targetUnit.isActive())
                                .thenReturn(true);

                when(targetUnit.getStatus())
                                .thenReturn(SpaceUnitStatus.AVAILABLE);

                when(reservationRepository
                                .existsOverlappingReservationExcludingId(
                                                targetUnitId,
                                                reservationId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED))
                                .thenReturn(true);

                ReservationRequest transferRequest = new ReservationRequest(
                                customerId,
                                targetUnitId,
                                startAt,
                                endAt,
                                ReservationPricingType.HOURLY,
                                "Transferência de unidade");

                IllegalStateException exception = assertThrows(
                                IllegalStateException.class,
                                () -> reservationService.update(
                                                reservationId,
                                                transferRequest));

                assertEquals(
                                "Já existe uma reserva para o período informado",
                                exception.getMessage());

                InOrder order = inOrder(
                                reservationRepository,
                                spaceUnitRepository);

                order.verify(reservationRepository)
                                .findByIdForUpdate(reservationId);

                order.verify(spaceUnitRepository)
                                .findByIdForUpdate(firstLockId);

                order.verify(spaceUnitRepository)
                                .findByIdForUpdate(secondLockId);

                order.verify(reservationRepository)
                                .existsOverlappingReservationExcludingId(
                                                targetUnitId,
                                                reservationId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED);

                verify(reservationRepository, never())
                                .saveAndFlush(any(Reservation.class));
        }
}