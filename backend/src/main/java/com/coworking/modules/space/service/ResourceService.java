
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.ResourceRequest;
import com.coworking.modules.space.dto.ResourceResponse;
import com.coworking.modules.space.entity.Resource;
import com.coworking.modules.space.repository.ResourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class ResourceService {

    private final ResourceRepository resourceRepository;

    public ResourceService(ResourceRepository resourceRepository) {
        this.resourceRepository = resourceRepository;
    }

    @Transactional
    public ResourceResponse create(ResourceRequest request) {

        validateName(request.name(), null);

        Resource resource = new Resource(
                request.name().trim(),
                request.description());

        return toResponse(resourceRepository.save(resource));
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> findAll(boolean activeOnly) {

        List<Resource> resources = activeOnly
                ? resourceRepository.findAllByActiveTrueOrderByNameAsc()
                : resourceRepository.findAllByOrderByNameAsc();

        return resources.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ResourceResponse findById(UUID id) {
        return toResponse(getResource(id));
    }

    @Transactional
    public ResourceResponse update(UUID id, ResourceRequest request) {

        Resource resource = getResource(id);

        validateName(request.name(), id);

        resource.update(
                request.name().trim(),
                request.description());

        return toResponse(resourceRepository.saveAndFlush(resource));
    }

    @Transactional
    public ResourceResponse updateStatus(UUID id, boolean active) {

        Resource resource = getResource(id);
        resource.setActive(active);

        return toResponse(resourceRepository.saveAndFlush(resource));
    }

    private Resource getResource(UUID id) {
        return resourceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Recurso não encontrado"));
    }

    private void validateName(String name, UUID currentId) {

        String normalizedName = name.trim();

        boolean alreadyExists = currentId == null
                ? resourceRepository.existsByNameIgnoreCase(normalizedName)
                : resourceRepository.existsByNameIgnoreCaseAndIdNot(
                        normalizedName,
                        currentId);

        if (alreadyExists) {
            throw new IllegalStateException(
                    "Já existe um recurso cadastrado com esse nome");
        }
    }

    private ResourceResponse toResponse(Resource resource) {
        return new ResourceResponse(
                resource.getId(),
                resource.getName(),
                resource.getDescription(),
                resource.isActive(),
                resource.getCreatedAt());
    }
}
