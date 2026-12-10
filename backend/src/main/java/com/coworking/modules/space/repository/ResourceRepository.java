package com.coworking.modules.space.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.coworking.modules.space.entity.Resource;

public interface ResourceRepository extends JpaRepository<Resource, UUID> {

    List<Resource> findAllByOrderByNameAsc();

    List<Resource> findAllByActiveTrueOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, UUID id);
}