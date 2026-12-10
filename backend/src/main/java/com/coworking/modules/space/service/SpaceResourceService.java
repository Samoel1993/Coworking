
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceResourceRequest;
import com.coworking.modules.space.entity.Resource;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceResource;
import com.coworking.modules.space.repository.ResourceRepository;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceResourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class SpaceResourceService {

    private final SpaceResourceRepository spaceResourceRepository;
    private final SpaceRepository spaceRepository;
    private final ResourceRepository resourceRepository;

    public SpaceResourceService(
            SpaceResourceRepository spaceResourceRepository,
            SpaceRepository spaceRepository,
            ResourceRepository resourceRepository) {

        this.spaceResourceRepository = spaceResourceRepository;
        this.spaceRepository = spaceRepository;
        this.resourceRepository = resourceRepository;
    }

    @Transactional
    public void addOrUpdate(UUID spaceId, SpaceResourceRequest request) {

        Space space = spaceRepository.findById(spaceId)
                .orElseThrow(() -> new NoSuchElementException("Espaço não encontrado"));

        Resource resource = resourceRepository.findById(request.resourceId())
                .orElseThrow(() -> new NoSuchElementException("Recurso não encontrado"));

        if (!resource.isActive()) {
            throw new IllegalStateException(
                    "Não é possível associar um recurso inativo");
        }

        SpaceResource association = spaceResourceRepository
                .findBySpace_IdAndResource_Id(spaceId, request.resourceId())
                .orElse(null);

        if (association != null) {
            association.updateQuantity(request.quantity());
            spaceResourceRepository.save(association);
            return;
        }

        spaceResourceRepository.save(
                new SpaceResource(space, resource, request.quantity()));
    }

    @Transactional(readOnly = true)
    public List<SpaceResourceResponse> findAll(UUID spaceId) {

        if (!spaceRepository.existsById(spaceId)) {
            throw new NoSuchElementException("Espaço não encontrado");
        }

        return spaceResourceRepository.findAllBySpace_Id(spaceId)
                .stream()
                .map(item -> new SpaceResourceResponse(
                        item.getResource().getId(),
                        item.getResource().getName(),
                        item.getQuantity()))
                .toList();
    }

    public record SpaceResourceResponse(
            UUID resourceId,
            String resourceName,
            Integer quantity) {
    }
}
