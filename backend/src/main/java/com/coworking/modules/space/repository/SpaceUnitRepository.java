package com.coworking.modules.space.repository;

import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.entity.SpaceUnitStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpaceUnitRepository
        extends JpaRepository<SpaceUnit, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT su
            FROM SpaceUnit su
            WHERE su.id = :id
            """)
    Optional<SpaceUnit> findByIdForUpdate(
            @Param("id") UUID id);

    List<SpaceUnit> findAllBySpaceIdOrderByNameAsc(
            UUID spaceId);

    List<SpaceUnit> findAllBySpaceIdAndActiveTrueOrderByNameAsc(
            UUID spaceId);

    List<SpaceUnit> findAllByStatusOrderByNameAsc(
            SpaceUnitStatus status);

    boolean existsBySpaceIdAndNameIgnoreCase(
            UUID spaceId,
            String name);

    boolean existsBySpaceIdAndNameIgnoreCaseAndIdNot(
            UUID spaceId,
            String name,
            UUID id);
}