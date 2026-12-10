package com.coworking.modules.reservation.service;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.repository.CustomerRepository;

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

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class ReservationService {

        private static final BigDecimal SECONDS_PER_HOUR = BigDecimal.valueOf(3600);

        private static final BigDecimal SECONDS_PER_DAY = BigDecimal.valueOf(86400);

        private static final BigDecimal MAX_AMOUNT = new BigDecimal("9999999999.99");

        private final ReservationRepository reservationRepository;
        private final CustomerRepository customerRepository;
        private final SpaceUnitRepository spaceUnitRepository;

        public ReservationService(
                        ReservationRepository reservationRepository,
                        CustomerRepository customerRepository,
                        SpaceUnitRepository spaceUnitRepository) {

                this.reservationRepository = reservationRepository;
                this.customerRepository = customerRepository;
                this.spaceUnitRepository = spaceUnitRepository;
        }

        // ==========================================
        // CADASTRO
        // ==========================================

        @Transactional
        public ReservationResponse create(ReservationRequest request) {

                validateFuturePeriod(
                                request.startAt(),
                                request.endAt());

                Customer customer = findCustomer(request.customerId());

                SpaceUnit spaceUnit = findSpaceUnitForUpdate(request.spaceUnitId());
                validateCustomer(customer);
                validateSpaceUnit(spaceUnit);

                validateAvailability(
                                spaceUnit.getId(),
                                request.startAt(),
                                request.endAt(),
                                null);

                BigDecimal unitPrice = resolveUnitPrice(
                                spaceUnit,
                                request.pricingType());

                BigDecimal totalAmount = calculateTotalAmount(
                                request.startAt(),
                                request.endAt(),
                                request.pricingType(),
                                unitPrice);

                Reservation reservation = new Reservation(
                                customer,
                                spaceUnit,
                                request.startAt(),
                                request.endAt(),
                                request.pricingType(),
                                unitPrice,
                                totalAmount,
                                normalizeNotes(request.notes()));

                return toResponse(saveReservation(reservation));
        }

        // ==========================================
        // CONSULTAS
        // ==========================================

        @Transactional(readOnly = true)
        public List<ReservationResponse> findAll() {

                return reservationRepository
                                .findAllByOrderByStartAtAsc()
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional(readOnly = true)
        public ReservationResponse findById(UUID id) {

                return toResponse(findReservation(id));
        }

        @Transactional(readOnly = true)
        public List<ReservationResponse> findByCustomer(
                        UUID customerId) {

                findCustomer(customerId);

                return reservationRepository
                                .findAllByCustomerIdOrderByStartAtDesc(customerId)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<ReservationResponse> findBySpaceUnit(
                        UUID spaceUnitId) {

                findSpaceUnit(spaceUnitId);

                return reservationRepository
                                .findAllBySpaceUnitIdOrderByStartAtAsc(spaceUnitId)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<ReservationResponse> findByStatus(
                        ReservationStatus status) {

                return reservationRepository
                                .findAllByStatusOrderByStartAtAsc(status)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<ReservationResponse> findByPeriod(
                        OffsetDateTime startAt,
                        OffsetDateTime endAt) {

                validatePeriod(startAt, endAt);

                return reservationRepository
                                .findByPeriod(startAt, endAt)
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        // ==========================================
        // ATUALIZAÇÃO
        // ==========================================

        @Transactional
        public ReservationResponse update(
                        UUID id,
                        ReservationRequest request) {

                Reservation reservation = findReservationForUpdate(id);

                if (reservation.getStatus() != ReservationStatus.PENDING) {
                        throw new IllegalStateException(
                                        "Somente reservas pendentes podem ser editadas");
                }

                validateFuturePeriod(
                                request.startAt(),
                                request.endAt());

                Customer customer = findCustomer(request.customerId());

                UUID currentUnitId = reservation.getSpaceUnit().getId();
                UUID targetUnitId = request.spaceUnitId();

                SpaceUnit spaceUnit;

                if (currentUnitId.equals(targetUnitId)) {

                        spaceUnit = findSpaceUnitForUpdate(targetUnitId);

                } else if (currentUnitId.compareTo(targetUnitId) < 0) {

                        findSpaceUnitForUpdate(currentUnitId);
                        spaceUnit = findSpaceUnitForUpdate(targetUnitId);

                } else {

                        spaceUnit = findSpaceUnitForUpdate(targetUnitId);
                        findSpaceUnitForUpdate(currentUnitId);
                }

                validateCustomer(customer);
                validateSpaceUnit(spaceUnit);

                validateAvailability(
                                spaceUnit.getId(),
                                request.startAt(),
                                request.endAt(),
                                reservation.getId());

                boolean sameSpaceUnit = currentUnitId.equals(spaceUnit.getId());

                boolean samePricingType = reservation.getPricingType() == request.pricingType();

                BigDecimal unitPrice;

                if (sameSpaceUnit && samePricingType) {

                        unitPrice = reservation.getUnitPrice();

                } else {

                        unitPrice = resolveUnitPrice(
                                        spaceUnit,
                                        request.pricingType());
                }

                BigDecimal totalAmount = calculateTotalAmount(
                                request.startAt(),
                                request.endAt(),
                                request.pricingType(),
                                unitPrice);

                reservation.update(
                                customer,
                                spaceUnit,
                                request.startAt(),
                                request.endAt(),
                                request.pricingType(),
                                unitPrice,
                                totalAmount,
                                normalizeNotes(request.notes()));

                return toResponse(saveReservation(reservation));
        }
        // ==========================================
        // CONFIRMAÇÃO
        // ==========================================

        @Transactional
        public ReservationResponse confirm(UUID id) {

                Reservation reservation = findReservationForUpdate(id);

                if (reservation.getStatus() != ReservationStatus.PENDING) {
                        throw new IllegalStateException(
                                        "Somente reservas pendentes podem ser confirmadas");
                }

                SpaceUnit spaceUnit = findSpaceUnitForUpdate(
                                reservation.getSpaceUnit().getId());

                validateCustomer(reservation.getCustomer());
                validateSpaceUnit(spaceUnit);

                validateAvailability(
                                spaceUnit.getId(),
                                reservation.getStartAt(),
                                reservation.getEndAt(),
                                reservation.getId());

                reservation.confirm();

                return toResponse(saveReservation(reservation));
        }

        // ==========================================
        // CONCLUSÃO
        // ==========================================

        @Transactional
        public ReservationResponse complete(UUID id) {

                Reservation reservation = findReservationForUpdate(id);

                if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
                        throw new IllegalStateException(
                                        "Somente reservas confirmadas podem ser concluídas");
                }

                if (OffsetDateTime.now().isBefore(reservation.getEndAt())) {
                        throw new IllegalStateException(
                                        "A reserva somente pode ser concluída após o término");
                }

                reservation.complete();

                return toResponse(saveReservation(reservation));
        }

        // ==========================================
        // CANCELAMENTO
        // ==========================================

        @Transactional
        public ReservationResponse cancel(
                        UUID id,
                        ReservationCancellationRequest request) {

                Reservation reservation = findReservationForUpdate(id);

                reservation.cancel(request.reason());

                return toResponse(saveReservation(reservation));
        }

        // ==========================================
        // DISPONIBILIDADE
        // ==========================================

        @Transactional(readOnly = true)
        public AvailabilityResponse checkAvailability(
                        AvailabilityRequest request) {

                validateFuturePeriod(
                                request.startAt(),
                                request.endAt());

                SpaceUnit spaceUnit = findSpaceUnit(request.spaceUnitId());

                if (request.reservationId() != null) {

                        Reservation reservation = findReservation(
                                        request.reservationId());

                        if (reservation.getStatus() != ReservationStatus.PENDING) {
                                throw new IllegalStateException(
                                                "Somente reservas pendentes podem ser editadas");
                        }
                }

                if (!spaceUnit.getSpace().isActive()) {

                        return availabilityResponse(
                                        spaceUnit,
                                        request,
                                        false,
                                        "O espaço está inativo");
                }

                if (!spaceUnit.isActive()) {

                        return availabilityResponse(
                                        spaceUnit,
                                        request,
                                        false,
                                        "A unidade está inativa");
                }

                if (spaceUnit.getStatus() != SpaceUnitStatus.AVAILABLE) {

                        return availabilityResponse(
                                        spaceUnit,
                                        request,
                                        false,
                                        "A unidade não está disponível para reservas");
                }

                boolean overlapping = hasOverlap(
                                spaceUnit.getId(),
                                request.startAt(),
                                request.endAt(),
                                request.reservationId());

                if (overlapping) {

                        return availabilityResponse(
                                        spaceUnit,
                                        request,
                                        false,
                                        "Já existe uma reserva para o período informado");
                }

                return availabilityResponse(
                                spaceUnit,
                                request,
                                true,
                                "A unidade está disponível para reserva");
        }

        // ==========================================
        // VALIDAÇÕES
        // ==========================================

        private void validatePeriod(
                        OffsetDateTime startAt,
                        OffsetDateTime endAt) {

                if (startAt == null || endAt == null) {
                        throw new IllegalArgumentException(
                                        "As datas de início e término são obrigatórias");
                }

                if (!endAt.isAfter(startAt)) {
                        throw new IllegalArgumentException(
                                        "A data de término deve ser posterior à data de início");
                }
        }

        private void validateFuturePeriod(
                        OffsetDateTime startAt,
                        OffsetDateTime endAt) {

                validatePeriod(startAt, endAt);

                if (startAt.isBefore(OffsetDateTime.now())) {
                        throw new IllegalArgumentException(
                                        "A data de início não pode estar no passado");
                }
        }

        private void validateCustomer(Customer customer) {

                if (!customer.isActive()) {
                        throw new IllegalStateException(
                                        "Não é possível reservar para um cliente inativo");
                }
        }

        private void validateSpaceUnit(SpaceUnit spaceUnit) {

                if (!spaceUnit.getSpace().isActive()) {
                        throw new IllegalStateException(
                                        "O espaço está inativo");
                }

                if (!spaceUnit.isActive()) {
                        throw new IllegalStateException(
                                        "A unidade está inativa");
                }

                if (spaceUnit.getStatus() != SpaceUnitStatus.AVAILABLE) {
                        throw new IllegalStateException(
                                        "A unidade não está disponível para reservas");
                }
        }

        private void validateAvailability(
                        UUID spaceUnitId,
                        OffsetDateTime startAt,
                        OffsetDateTime endAt,
                        UUID reservationId) {

                if (hasOverlap(
                                spaceUnitId,
                                startAt,
                                endAt,
                                reservationId)) {

                        throw new IllegalStateException(
                                        "Já existe uma reserva para o período informado");
                }
        }

        private boolean hasOverlap(
                        UUID spaceUnitId,
                        OffsetDateTime startAt,
                        OffsetDateTime endAt,
                        UUID reservationId) {

                if (reservationId == null) {

                        return reservationRepository
                                        .existsOverlappingReservation(
                                                        spaceUnitId,
                                                        startAt,
                                                        endAt,
                                                        ReservationStatus.CANCELLED);
                }

                return reservationRepository
                                .existsOverlappingReservationExcludingId(
                                                spaceUnitId,
                                                reservationId,
                                                startAt,
                                                endAt,
                                                ReservationStatus.CANCELLED);
        }

        // ==========================================
        // CÁLCULO FINANCEIRO
        // ==========================================

        private BigDecimal resolveUnitPrice(
                        SpaceUnit spaceUnit,
                        ReservationPricingType pricingType) {

                if (pricingType == null) {
                        throw new IllegalArgumentException(
                                        "O tipo de cobrança é obrigatório");
                }

                return switch (pricingType) {

                        case HOURLY -> spaceUnit.getHourlyPrice();

                        case DAILY -> spaceUnit.getDailyPrice();
                };
        }

        private BigDecimal calculateTotalAmount(
                        OffsetDateTime startAt,
                        OffsetDateTime endAt,
                        ReservationPricingType pricingType,
                        BigDecimal unitPrice) {

                validatePeriod(startAt, endAt);

                if (unitPrice == null || unitPrice.signum() < 0) {
                        throw new IllegalArgumentException(
                                        "O preço unitário não pode ser negativo ou nulo");
                }

                Duration duration = Duration.between(startAt, endAt);

                BigDecimal seconds = BigDecimal
                                .valueOf(duration.getSeconds())
                                .add(BigDecimal.valueOf(duration.getNano(), 9));

                BigDecimal totalAmount = switch (pricingType) {

                        case HOURLY -> unitPrice
                                        .multiply(seconds)
                                        .divide(
                                                        SECONDS_PER_HOUR,
                                                        2,
                                                        RoundingMode.HALF_UP);

                        case DAILY -> {

                                BigDecimal days = seconds.divide(
                                                SECONDS_PER_DAY,
                                                0,
                                                RoundingMode.CEILING);

                                yield unitPrice
                                                .multiply(days)
                                                .setScale(2, RoundingMode.HALF_UP);
                        }
                };

                if (totalAmount.compareTo(MAX_AMOUNT) > 0) {
                        throw new IllegalArgumentException(
                                        "O valor total excede o limite permitido");
                }

                return totalAmount;
        }

        // ==========================================
        // PERSISTÊNCIA
        // ==========================================

        private Reservation saveReservation(
                        Reservation reservation) {

                try {

                        return reservationRepository
                                        .saveAndFlush(reservation);

                } catch (DataIntegrityViolationException exception) {

                        if (isExclusionViolation(exception)) {

                                throw new IllegalStateException(
                                                "Já existe uma reserva para o período informado",
                                                exception);
                        }

                        throw exception;
                }
        }

        private boolean isExclusionViolation(Throwable exception) {

                Throwable cause = exception;

                while (cause != null) {

                        if (cause instanceof SQLException sqlException
                                        && "23P01".equals(sqlException.getSQLState())) {

                                return true;
                        }

                        cause = cause.getCause();
                }

                return false;
        }

        // ==========================================
        // BUSCAS INTERNAS
        // ==========================================

        private Reservation findReservation(UUID id) {

                return reservationRepository
                                .findById(id)
                                .orElseThrow(() -> new NoSuchElementException(
                                                "Reserva não encontrada"));
        }

        private Reservation findReservationForUpdate(UUID id) {

                return reservationRepository
                                .findByIdForUpdate(id)
                                .orElseThrow(() -> new NoSuchElementException(
                                                "Reserva não encontrada"));
        }

        private Customer findCustomer(UUID id) {

                return customerRepository
                                .findById(id)
                                .orElseThrow(() -> new NoSuchElementException(
                                                "Cliente não encontrado"));
        }

        private SpaceUnit findSpaceUnit(UUID id) {

                return spaceUnitRepository
                                .findById(id)
                                .orElseThrow(() -> new NoSuchElementException(
                                                "Unidade do espaço não encontrada"));
        }

        private SpaceUnit findSpaceUnitForUpdate(UUID id) {

                return spaceUnitRepository
                                .findByIdForUpdate(id)
                                .orElseThrow(() -> new NoSuchElementException(
                                                "Unidade do espaço não encontrada"));
        }

        private String normalizeNotes(String notes) {

                if (notes == null || notes.isBlank()) {
                        return null;
                }

                return notes.trim();
        }

        // ==========================================
        // MAPEAMENTO DOS DTOs
        // ==========================================

        private AvailabilityResponse availabilityResponse(
                        SpaceUnit spaceUnit,
                        AvailabilityRequest request,
                        boolean available,
                        String message) {

                return new AvailabilityResponse(
                                spaceUnit.getId(),
                                spaceUnit.getName(),
                                request.startAt(),
                                request.endAt(),
                                available,
                                message);
        }

        private ReservationResponse toResponse(
                        Reservation reservation) {

                return new ReservationResponse(
                                reservation.getId(),

                                reservation.getCustomer().getId(),
                                reservation.getCustomer().getFullName(),

                                reservation.getSpaceUnit().getSpace().getId(),
                                reservation.getSpaceUnit().getSpace().getName(),

                                reservation.getSpaceUnit().getId(),
                                reservation.getSpaceUnit().getName(),

                                reservation.getStartAt(),
                                reservation.getEndAt(),

                                reservation.getStatus(),
                                reservation.getPricingType(),

                                reservation.getUnitPrice(),
                                reservation.getTotalAmount(),

                                reservation.getNotes(),

                                reservation.getCancellationReason(),
                                reservation.getCancelledAt(),

                                reservation.getCreatedAt(),
                                reservation.getUpdatedAt());
        }
}