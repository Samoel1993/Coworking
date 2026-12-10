
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceUnitRequest;
import com.coworking.modules.space.dto.SpaceUnitResponse;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.entity.SpaceUnitPriceHistory;
import com.coworking.modules.space.entity.SpaceUnitStatus;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceUnitPriceHistoryRepository;
import com.coworking.modules.space.repository.SpaceUnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class SpaceUnitService {

    private final SpaceUnitRepository spaceUnitRepository;
    private final SpaceRepository spaceRepository;
    private final SpaceUnitPriceHistoryRepository priceHistoryRepository;

    public SpaceUnitService(
            SpaceUnitRepository spaceUnitRepository,
            SpaceRepository spaceRepository,
            SpaceUnitPriceHistoryRepository priceHistoryRepository) {

        this.spaceUnitRepository = spaceUnitRepository;
        this.spaceRepository = spaceRepository;
        this.priceHistoryRepository = priceHistoryRepository;
    }

    @Transactional
    public SpaceUnitResponse create(UUID spaceId, SpaceUnitRequest request) {

        Space space = getSpace(spaceId);

        validateName(spaceId, request.name(), null);

        SpaceUnit unit = new SpaceUnit(
                space,
                request.name().trim(),
                request.description(),
                request.capacity(),
                request.hourlyPrice(),
                request.dailyPrice());

        SpaceUnit savedUnit = spaceUnitRepository.save(unit);

        OffsetDateTime now = OffsetDateTime.now();

        SpaceUnitPriceHistory history = new SpaceUnitPriceHistory(
                savedUnit,
                savedUnit.getHourlyPrice(),
                savedUnit.getDailyPrice(),
                now);

        priceHistoryRepository.save(history);

        return toResponse(savedUnit);
    }

    @Transactional(readOnly = true)
    public List<SpaceUnitResponse> findAll(
            UUID spaceId,
            boolean activeOnly) {

        getSpace(spaceId);

        List<SpaceUnit> units = activeOnly
                ? spaceUnitRepository.findAllBySpaceIdAndActiveTrueOrderByNameAsc(spaceId)
                : spaceUnitRepository.findAllBySpaceIdOrderByNameAsc(spaceId);

        return units.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SpaceUnitResponse findById(UUID id) {
        return toResponse(getUnit(id));
    }

    @Transactional
    public SpaceUnitResponse update(UUID id, SpaceUnitRequest request) {

        SpaceUnit unit = getUnit(id);

        UUID spaceId = unit.getSpace().getId();

        validateName(spaceId, request.name(), id);

        boolean priceChanged = unit.getHourlyPrice().compareTo(request.hourlyPrice()) != 0
                || unit.getDailyPrice().compareTo(request.dailyPrice()) != 0;

        if (priceChanged) {
            OffsetDateTime now = OffsetDateTime.now();

            SpaceUnitPriceHistory currentHistory = priceHistoryRepository
                    .findFirstBySpaceUnitIdAndValidUntilIsNull(id)
                    .orElseThrow(() -> new IllegalStateException(
                            "Histórico de preço vigente não encontrado para esta unidade"));

            currentHistory.closePeriod(now);

            priceHistoryRepository.saveAndFlush(currentHistory);

            SpaceUnitPriceHistory newHistory = new SpaceUnitPriceHistory(
                    unit,
                    request.hourlyPrice(),
                    request.dailyPrice(),
                    now);

            priceHistoryRepository.save(newHistory);
        }

        unit.update(
                request.name().trim(),
                request.description(),
                request.capacity(),
                request.hourlyPrice(),
                request.dailyPrice());

        return toResponse(spaceUnitRepository.saveAndFlush(unit));
    }

    @Transactional
    public SpaceUnitResponse updateStatus(UUID id, SpaceUnitStatus status) {

        SpaceUnit unit = getUnit(id);
        unit.updateStatus(status);

        return toResponse(spaceUnitRepository.saveAndFlush(unit));
    }

    @Transactional
    public SpaceUnitResponse updateActive(UUID id, boolean active) {

        SpaceUnit unit = getUnit(id);
        unit.setActive(active);

        return toResponse(spaceUnitRepository.saveAndFlush(unit));
    }

    private Space getSpace(UUID id) {
        return spaceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Espaço não encontrado"));
    }

    private SpaceUnit getUnit(UUID id) {
        return spaceUnitRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Unidade não encontrada"));
    }

    private void validateName(
            UUID spaceId,
            String name,
            UUID currentId) {

        String normalizedName = name.trim();

        boolean alreadyExists = currentId == null
                ? spaceUnitRepository.existsBySpaceIdAndNameIgnoreCase(
                        spaceId,
                        normalizedName)
                : spaceUnitRepository.existsBySpaceIdAndNameIgnoreCaseAndIdNot(
                        spaceId,
                        normalizedName,
                        currentId);

        if (alreadyExists) {
            throw new IllegalStateException(
                    "Já existe uma unidade com esse nome neste espaço");
        }
    }

    private SpaceUnitResponse toResponse(SpaceUnit unit) {
        return new SpaceUnitResponse(
                unit.getId(),
                unit.getSpace().getId(),
                unit.getSpace().getName(),
                unit.getName(),
                unit.getDescription(),
                unit.getCapacity(),
                unit.getHourlyPrice(),
                unit.getDailyPrice(),
                unit.getStatus(),
                unit.isActive(),
                unit.getCreatedAt(),
                unit.getUpdatedAt());
    }
}
