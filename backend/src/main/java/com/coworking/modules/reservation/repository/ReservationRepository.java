package com.coworking.modules.reservation.repository;

import com.coworking.modules.reservation.entity.Reservation;
import com.coworking.modules.reservation.entity.ReservationStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository
        extends JpaRepository<Reservation, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT r
            FROM Reservation r
            WHERE r.id = :id
            """)
    Optional<Reservation> findByIdForUpdate(
            @Param("id") UUID id);

    List<Reservation> findAllByOrderByStartAtAsc();

    List<Reservation> findAllByCustomerIdOrderByStartAtDesc(
            UUID customerId);

    List<Reservation> findAllBySpaceUnitIdOrderByStartAtAsc(
            UUID spaceUnitId);

    List<Reservation> findAllByStatusOrderByStartAtAsc(
            ReservationStatus status);

    @Query("""
            SELECT r
            FROM Reservation r
            WHERE r.startAt < :endAt
              AND r.endAt > :startAt
            ORDER BY r.startAt ASC
            """)
    List<Reservation> findByPeriod(
            @Param("startAt") OffsetDateTime startAt,
            @Param("endAt") OffsetDateTime endAt);

    @Query("""
            SELECT CASE WHEN COUNT(r) > 0
                THEN true ELSE false END
            FROM Reservation r
            WHERE r.spaceUnit.id = :spaceUnitId
              AND r.status <> :cancelledStatus
              AND r.startAt < :endAt
              AND r.endAt > :startAt
            """)
    boolean existsOverlappingReservation(
            @Param("spaceUnitId") UUID spaceUnitId,
            @Param("startAt") OffsetDateTime startAt,
            @Param("endAt") OffsetDateTime endAt,
            @Param("cancelledStatus")
            ReservationStatus cancelledStatus);

    @Query("""
            SELECT CASE WHEN COUNT(r) > 0
                THEN true ELSE false END
            FROM Reservation r
            WHERE r.spaceUnit.id = :spaceUnitId
              AND r.id <> :reservationId
              AND r.status <> :cancelledStatus
              AND r.startAt < :endAt
              AND r.endAt > :startAt
            """)
    boolean existsOverlappingReservationExcludingId(
            @Param("spaceUnitId") UUID spaceUnitId,
            @Param("reservationId") UUID reservationId,
            @Param("startAt") OffsetDateTime startAt,
            @Param("endAt") OffsetDateTime endAt,
            @Param("cancelledStatus")
            ReservationStatus cancelledStatus);
}