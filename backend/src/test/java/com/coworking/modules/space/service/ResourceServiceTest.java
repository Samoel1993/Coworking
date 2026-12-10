
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.ResourceRequest;
import com.coworking.modules.space.dto.ResourceResponse;
import com.coworking.modules.space.entity.Resource;
import com.coworking.modules.space.repository.ResourceRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ResourceServiceTest {

    @Mock
    private ResourceRepository resourceRepository;

    @InjectMocks
    private ResourceService resourceService;

    private Resource resource;

    private UUID resourceId;

    @BeforeEach
    void setUp() {
        resourceId = UUID.randomUUID();

        resource = new Resource(
                "Projetor",
                "Projetor multimídia");
    }

    @Test
    void shouldCreateResourceSuccessfully() {

        ResourceRequest request = new ResourceRequest(
                "Projetor",
                "Projetor multimídia");

        when(resourceRepository.existsByNameIgnoreCase("Projetor"))
                .thenReturn(false);

        when(resourceRepository.save(any(Resource.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResourceResponse response = resourceService.create(request);

        assertNotNull(response);
        assertEquals("Projetor", response.name());
        assertEquals("Projetor multimídia", response.description());
        assertTrue(response.active());

        verify(resourceRepository).save(any(Resource.class));
    }

    @Test
    void shouldThrowExceptionWhenCreatingDuplicateResource() {

        ResourceRequest request = new ResourceRequest(
                "Projetor",
                "Projetor multimídia");

        when(resourceRepository.existsByNameIgnoreCase("Projetor"))
                .thenReturn(true);

        assertThrows(
                IllegalStateException.class,
                () -> resourceService.create(request));

        verify(resourceRepository, never()).save(any(Resource.class));
    }

    @Test
    void shouldFindAllResources() {

        when(resourceRepository.findAllByOrderByNameAsc())
                .thenReturn(List.of(resource));

        List<ResourceResponse> response = resourceService.findAll(false);

        assertEquals(1, response.size());
        assertEquals("Projetor", response.get(0).name());

        verify(resourceRepository).findAllByOrderByNameAsc();
    }

    @Test
    void shouldFindOnlyActiveResources() {

        when(resourceRepository.findAllByActiveTrueOrderByNameAsc())
                .thenReturn(List.of(resource));

        List<ResourceResponse> response = resourceService.findAll(true);

        assertEquals(1, response.size());
        assertTrue(response.get(0).active());

        verify(resourceRepository).findAllByActiveTrueOrderByNameAsc();
    }

    @Test
    void shouldFindResourceById() {

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        ResourceResponse response = resourceService.findById(resourceId);

        assertNotNull(response);
        assertEquals("Projetor", response.name());
    }

    @Test
    void shouldThrowExceptionWhenResourceDoesNotExist() {

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.empty());

        assertThrows(
                NoSuchElementException.class,
                () -> resourceService.findById(resourceId));
    }

    @Test
    void shouldUpdateResourceSuccessfully() {

        ResourceRequest request = new ResourceRequest(
                "Projetor HD",
                "Projetor de alta resolução");

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        when(resourceRepository.existsByNameIgnoreCaseAndIdNot(
                "Projetor HD",
                resourceId)).thenReturn(false);

        when(resourceRepository.saveAndFlush(any(Resource.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResourceResponse response = resourceService.update(resourceId, request);

        assertEquals("Projetor HD", response.name());
        assertEquals("Projetor de alta resolução", response.description());
    }

    @Test
    void shouldThrowExceptionWhenUpdatingToDuplicateName() {

        ResourceRequest request = new ResourceRequest(
                "Projetor Existente",
                "Descrição");

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        when(resourceRepository.existsByNameIgnoreCaseAndIdNot(
                "Projetor Existente",
                resourceId)).thenReturn(true);

        assertThrows(
                IllegalStateException.class,
                () -> resourceService.update(resourceId, request));

        verify(resourceRepository, never()).saveAndFlush(any(Resource.class));
    }

    @Test
    void shouldDeactivateResource() {

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        when(resourceRepository.saveAndFlush(any(Resource.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResourceResponse response = resourceService.updateStatus(resourceId, false);

        assertFalse(response.active());
    }
}
