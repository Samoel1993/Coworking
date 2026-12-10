package com.coworking.modules.space.repository;

import com.coworking.modules.space.entity.SpaceUnitPriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpaceUnitPriceHistoryRepository
        extends JpaRepository<SpaceUnitPriceHistory, UUID> {

    List<SpaceUnitPriceHistory> findAllBySpaceUnitIdOrderByValidFromDesc(
            UUID spaceUnitId);

    Optional<SpaceUnitPriceHistory> findFirstBySpaceUnitIdAndValidUntilIsNull(
            UUID spaceUnitId);
}