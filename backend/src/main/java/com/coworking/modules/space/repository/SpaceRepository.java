package com.coworking.modules.space.repository;

import com.coworking.modules.space.entity.Space;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpaceRepository extends JpaRepository<Space, UUID> {

    List<Space> findAllByOrderByNameAsc();

    List<Space> findAllByActiveTrueOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);
    
    boolean existsByNameIgnoreCaseAndIdNot(String name, UUID id);
}
