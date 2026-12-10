package com.coworking.modules.reservation.controller;

import com.coworking.modules.reservation.dto.AvailabilityRequest;
import com.coworking.modules.reservation.dto.AvailabilityResponse;
import com.coworking.modules.reservation.dto.ReservationRequest;
import com.coworking.modules.reservation.dto.ReservationResponse;
import com.coworking.modules.reservation.dto.ReservationCancellationRequest;

import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.service.ReservationService;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(
            ReservationService reservationService) {

        this.reservationService = reservationService;
    }

    // ==========================================
    // CADASTRO
    // ==========================================

    @PostMapping
    public ResponseEntity<ReservationResponse> create(
            @Valid @RequestBody ReservationRequest request) {

        ReservationResponse response = reservationService.create(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // ==========================================
    // CONSULTAS
    // ==========================================

    @GetMapping
    public ResponseEntity<List<ReservationResponse>> findAll() {

        return ResponseEntity.ok(
                reservationService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponse> findById(
            @PathVariable UUID id) {

        return ResponseEntity.ok(
                reservationService.findById(id));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<ReservationResponse>> findByCustomer(
            @PathVariable UUID customerId) {

        return ResponseEntity.ok(
                reservationService.findByCustomer(customerId));
    }

    @GetMapping("/space-unit/{spaceUnitId}")
    public ResponseEntity<List<ReservationResponse>> findBySpaceUnit(
            @PathVariable UUID spaceUnitId) {

        return ResponseEntity.ok(
                reservationService.findBySpaceUnit(spaceUnitId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<ReservationResponse>> findByStatus(
            @PathVariable ReservationStatus status) {

        return ResponseEntity.ok(
                reservationService.findByStatus(status));
    }

    @GetMapping("/period")
    public ResponseEntity<List<ReservationResponse>> findByPeriod(

            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime startAt,

            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime endAt) {

        return ResponseEntity.ok(
                reservationService.findByPeriod(startAt, endAt));
    }

    // ==========================================
    // ATUALIZAÇÃO
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<ReservationResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody ReservationRequest request) {

        return ResponseEntity.ok(
                reservationService.update(id, request));
    }

    // ==========================================
    // CONFIRMAÇÃO
    // ==========================================

    @PatchMapping("/{id}/confirm")
    public ResponseEntity<ReservationResponse> confirm(
            @PathVariable UUID id) {

        return ResponseEntity.ok(
                reservationService.confirm(id));
    }

    // ==========================================
    // CONCLUSÃO
    // ==========================================

    @PatchMapping("/{id}/complete")
    public ResponseEntity<ReservationResponse> complete(
            @PathVariable UUID id) {

        return ResponseEntity.ok(
                reservationService.complete(id));
    }

    // ==========================================
    // CANCELAMENTO
    // ==========================================

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponse> cancel(
            @PathVariable UUID id,
            @Valid @RequestBody ReservationCancellationRequest request) {

        return ResponseEntity.ok(
                reservationService.cancel(id, request));
    }

    // ==========================================
    // DISPONIBILIDADE
    // ==========================================

    @PostMapping("/availability")
    public ResponseEntity<AvailabilityResponse> checkAvailability(
            @Valid @RequestBody AvailabilityRequest request) {

        return ResponseEntity.ok(
                reservationService.checkAvailability(request));
    }
}