
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceUnitRequest;
import com.coworking.modules.space.dto.SpaceUnitResponse;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.entity.SpaceUnitPriceHistory;
import com.coworking.modules.space.entity.SpaceUnitStatus;
import com.coworking.modules.space.entity.SpaceType;
import org.springframework.test.util.ReflectionTestUtils;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceUnitPriceHistoryRepository;
import com.coworking.modules.space.repository.SpaceUnitRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SpaceUnitServiceTest {

    @Mock
    private SpaceUnitRepository spaceUnitRepository;

    @Mock
    private SpaceRepository spaceRepository;

    @Mock
    private SpaceUnitPriceHistoryRepository priceHistoryRepository;

    @InjectMocks
    private SpaceUnitService spaceUnitService;

    private Space space;
    private SpaceUnit unit;
    private UUID spaceId;
    private UUID unitId;

    private BigDecimal hourlyPrice;
    private BigDecimal dailyPrice;

    @BeforeEach
    void setUp() {
        spaceId = UUID.randomUUID();
        unitId = UUID.randomUUID();

        hourlyPrice = new BigDecimal("50.00");
        dailyPrice = new BigDecimal("300.00");

        space = new Space(
                "Unidade Central",
                "Espaço principal",
                SpaceType.COWORKING_AREA,
                "Primeiro andar");

        ReflectionTestUtils.setField(space, "id", spaceId);

        unit = new SpaceUnit(
                space,
                "Sala 01",
                "Sala para reuniões",
                8,
                hourlyPrice,
                dailyPrice);

        ReflectionTestUtils.setField(unit, "id", unitId);
    }

    @Test
    void shouldCreateSpaceUnitAndInitialPriceHistory() {

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala 01",
                "Sala para reuniões",
                8,
                hourlyPrice,
                dailyPrice);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceUnitRepository.existsBySpaceIdAndNameIgnoreCase(
                spaceId, "Sala 01"))
                .thenReturn(false);

        when(spaceUnitRepository.save(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.create(spaceId, request);

        assertNotNull(response);
        assertEquals("Sala 01", response.name());
        assertEquals(8, response.capacity());
        assertEquals(hourlyPrice, response.hourlyPrice());
        assertEquals(dailyPrice, response.dailyPrice());
        assertEquals(SpaceUnitStatus.AVAILABLE, response.status());
        assertTrue(response.active());

        verify(spaceUnitRepository).save(any(SpaceUnit.class));
        verify(priceHistoryRepository).save(any(SpaceUnitPriceHistory.class));
    }

    @Test
    void shouldThrowExceptionWhenSpaceDoesNotExist() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.empty());

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala 01",
                "Sala para reuniões",
                8,
                hourlyPrice,
                dailyPrice);

        assertThrows(
                NoSuchElementException.class,
                () -> spaceUnitService.create(spaceId, request));

        verify(spaceUnitRepository, never()).save(any(SpaceUnit.class));
        verify(priceHistoryRepository, never())
                .save(any(SpaceUnitPriceHistory.class));
    }

    @Test
    void shouldThrowExceptionWhenCreatingDuplicateUnitName() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceUnitRepository.existsBySpaceIdAndNameIgnoreCase(
                spaceId, "Sala 01"))
                .thenReturn(true);

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala 01",
                "Sala para reuniões",
                8,
                hourlyPrice,
                dailyPrice);

        assertThrows(
                IllegalStateException.class,
                () -> spaceUnitService.create(spaceId, request));

        verify(spaceUnitRepository, never()).save(any(SpaceUnit.class));
    }

    @Test
    void shouldFindAllUnits() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceUnitRepository.findAllBySpaceIdOrderByNameAsc(spaceId))
                .thenReturn(List.of(unit));

        List<SpaceUnitResponse> response = spaceUnitService.findAll(spaceId, false);

        assertEquals(1, response.size());
        assertEquals("Sala 01", response.get(0).name());

        verify(spaceUnitRepository)
                .findAllBySpaceIdOrderByNameAsc(spaceId);
    }

    @Test
    void shouldFindOnlyActiveUnits() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceUnitRepository
                .findAllBySpaceIdAndActiveTrueOrderByNameAsc(spaceId))
                .thenReturn(List.of(unit));

        List<SpaceUnitResponse> response = spaceUnitService.findAll(spaceId, true);

        assertEquals(1, response.size());
        assertTrue(response.get(0).active());

        verify(spaceUnitRepository)
                .findAllBySpaceIdAndActiveTrueOrderByNameAsc(spaceId);
    }

    @Test
    void shouldFindUnitById() {

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        SpaceUnitResponse response = spaceUnitService.findById(unitId);

        assertNotNull(response);
        assertEquals("Sala 01", response.name());
        assertEquals(hourlyPrice, response.hourlyPrice());
    }

    @Test
    void shouldThrowExceptionWhenUnitDoesNotExist() {

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.empty());

        assertThrows(
                NoSuchElementException.class,
                () -> spaceUnitService.findById(unitId));
    }

    @Test
    void shouldUpdateUnitWithoutCreatingNewPriceHistory() {

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala Atualizada",
                "Descrição atualizada",
                10,
                hourlyPrice,
                dailyPrice);

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository
                .existsBySpaceIdAndNameIgnoreCaseAndIdNot(
                        any(UUID.class),
                        eq("Sala Atualizada"),
                        eq(unitId)))
                .thenReturn(false);

        when(spaceUnitRepository.saveAndFlush(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.update(unitId, request);

        assertEquals("Sala Atualizada", response.name());
        assertEquals(10, response.capacity());
        assertEquals(hourlyPrice, response.hourlyPrice());

        verify(priceHistoryRepository, never())
                .findFirstBySpaceUnitIdAndValidUntilIsNull(any(UUID.class));

        verify(priceHistoryRepository, never())
                .save(any(SpaceUnitPriceHistory.class));
    }

    @Test
    void shouldUpdatePriceAndCreateNewHistory() {

        BigDecimal newHourlyPrice = new BigDecimal("70.00");
        BigDecimal newDailyPrice = new BigDecimal("400.00");

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala 01",
                "Sala para reuniões",
                8,
                newHourlyPrice,
                newDailyPrice);

        SpaceUnitPriceHistory currentHistory = new SpaceUnitPriceHistory(
                unit,
                hourlyPrice,
                dailyPrice,
                java.time.OffsetDateTime.now().minusDays(10));

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository
                .existsBySpaceIdAndNameIgnoreCaseAndIdNot(
                        any(UUID.class),
                        eq("Sala 01"),
                        eq(unitId)))
                .thenReturn(false);

        when(priceHistoryRepository
                .findFirstBySpaceUnitIdAndValidUntilIsNull(unitId))
                .thenReturn(Optional.of(currentHistory));

        when(spaceUnitRepository.saveAndFlush(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.update(unitId, request);

        assertEquals(newHourlyPrice, response.hourlyPrice());
        assertEquals(newDailyPrice, response.dailyPrice());

        assertNotNull(currentHistory.getValidUntil());

        verify(priceHistoryRepository).saveAndFlush(currentHistory);
        verify(priceHistoryRepository).save(any(SpaceUnitPriceHistory.class));
    }

    @Test
    void shouldThrowExceptionWhenCurrentPriceHistoryDoesNotExist() {

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala 01",
                "Sala para reuniões",
                8,
                new BigDecimal("70.00"),
                dailyPrice);

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository
                .existsBySpaceIdAndNameIgnoreCaseAndIdNot(
                        any(UUID.class),
                        eq("Sala 01"),
                        eq(unitId)))
                .thenReturn(false);

        when(priceHistoryRepository
                .findFirstBySpaceUnitIdAndValidUntilIsNull(unitId))
                .thenReturn(Optional.empty());

        assertThrows(
                IllegalStateException.class,
                () -> spaceUnitService.update(unitId, request));

        verify(spaceUnitRepository, never())
                .saveAndFlush(any(SpaceUnit.class));
    }

    @Test
    void shouldThrowExceptionWhenUpdatingToDuplicateName() {

        SpaceUnitRequest request = new SpaceUnitRequest(
                "Sala Existente",
                "Descrição",
                8,
                hourlyPrice,
                dailyPrice);

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository
                .existsBySpaceIdAndNameIgnoreCaseAndIdNot(
                        any(UUID.class),
                        eq("Sala Existente"),
                        eq(unitId)))
                .thenReturn(true);

        assertThrows(
                IllegalStateException.class,
                () -> spaceUnitService.update(unitId, request));

        verify(spaceUnitRepository, never())
                .saveAndFlush(any(SpaceUnit.class));
    }

    @Test
    void shouldUpdateUnitStatus() {

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository.saveAndFlush(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.updateStatus(
                unitId,
                SpaceUnitStatus.MAINTENANCE);

        assertEquals(SpaceUnitStatus.MAINTENANCE, response.status());
    }

    @Test
    void shouldDeactivateUnit() {

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository.saveAndFlush(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.updateActive(unitId, false);

        assertFalse(response.active());
    }

    @Test
    void shouldActivateUnit() {

        unit.setActive(false);

        when(spaceUnitRepository.findById(unitId))
                .thenReturn(Optional.of(unit));

        when(spaceUnitRepository.saveAndFlush(any(SpaceUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceUnitResponse response = spaceUnitService.updateActive(unitId, true);

        assertTrue(response.active());
    }
}
