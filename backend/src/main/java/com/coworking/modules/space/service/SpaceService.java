package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceRequest;
import com.coworking.modules.space.dto.SpaceResponse;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.repository.SpaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class SpaceService {

    private final SpaceRepository spaceRepository;

    public SpaceService(SpaceRepository spaceRepository) {
        this.spaceRepository = spaceRepository;
    }

    @Transactional
    public SpaceResponse create(SpaceRequest request) {

        validateName(request.name(), null);

        Space space = new Space(
                request.name().trim(),
                request.description(),
                request.type(),
                request.locationDescription()
        );

        return toResponse(spaceRepository.save(space));
    }

    @Transactional(readOnly = true)
    public List<SpaceResponse> findAll(boolean activeOnly) {

        List<Space> spaces = activeOnly
                ? spaceRepository.findAllByActiveTrueOrderByNameAsc()
                : spaceRepository.findAllByOrderByNameAsc();

        return spaces.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SpaceResponse findById(UUID id) {
        return toResponse(getSpace(id));
    }

    @Transactional
    public SpaceResponse update(UUID id, SpaceRequest request) {

        Space space = getSpace(id);

        validateName(request.name(), id);

        space.update(
                request.name().trim(),
                request.description(),
                request.type(),
                request.locationDescription()
        );

        return toResponse(spaceRepository.saveAndFlush(space));
    }

    @Transactional
    public SpaceResponse updateStatus(UUID id, boolean active) {

        Space space = getSpace(id);
        space.setActive(active);

        return toResponse(spaceRepository.saveAndFlush(space));
    }

    private Space getSpace(UUID id) {
        return spaceRepository.findById(id)
                .orElseThrow(() ->
                        new NoSuchElementException("Espaço não encontrado"));
    }

    private void validateName(String name, UUID currentId) {

        String normalizedName = name.trim();

        boolean alreadyExists = currentId == null
                ? spaceRepository.existsByNameIgnoreCase(normalizedName)
                : spaceRepository.existsByNameIgnoreCaseAndIdNot(
                        normalizedName,
                        currentId
                );

        if (alreadyExists) {
            throw new IllegalStateException(
                    "Já existe um espaço cadastrado com esse nome"
            );
        }
    }

    private SpaceResponse toResponse(Space space) {

        return new SpaceResponse(
                space.getId(),
                space.getName(),
                space.getDescription(),
                space.getSpaceType(),
                space.getLocationDescription(),
                space.isActive(),
                space.getCreatedAt(),
                space.getUpdatedAt()
        );
    }
}