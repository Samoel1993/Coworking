package com.coworking.modules.space.repository;

import com.coworking.modules.space.entity.SpaceResource;
import com.coworking.modules.space.entity.SpaceResourceId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpaceResourceRepository
        extends JpaRepository<SpaceResource, SpaceResourceId> {

    List<SpaceResource> findAllBySpace_Id(UUID spaceId);

    Optional<SpaceResource> findBySpace_IdAndResource_Id(
            UUID spaceId,
            UUID resourceId
    );

    boolean existsBySpace_IdAndResource_Id(
            UUID spaceId,
            UUID resourceId
    );
}