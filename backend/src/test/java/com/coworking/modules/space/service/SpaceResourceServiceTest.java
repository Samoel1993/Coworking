
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceResourceRequest;
import com.coworking.modules.space.entity.Resource;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceResource;
import com.coworking.modules.space.entity.SpaceType;
import com.coworking.modules.space.repository.ResourceRepository;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceResourceRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SpaceResourceServiceTest {

    @Mock
    private SpaceResourceRepository spaceResourceRepository;

    @Mock
    private SpaceRepository spaceRepository;

    @Mock
    private ResourceRepository resourceRepository;

    @InjectMocks
    private SpaceResourceService spaceResourceService;

    private Space space;
    private Resource resource;

    private UUID spaceId;
    private UUID resourceId;

    @BeforeEach
    void setUp() {
        spaceId = UUID.randomUUID();
        resourceId = UUID.randomUUID();

        space = new Space(
                "Unidade Central",
                "Espaço principal",
                SpaceType.COWORKING_AREA,
                "Primeiro andar");

        ReflectionTestUtils.setField(space, "id", spaceId);

        resource = new Resource(
                "Projetor",
                "Projetor multimídia");

        ReflectionTestUtils.setField(resource, "id", resourceId);
    }

    @Test
    void shouldCreateSpaceResourceAssociation() {

        SpaceResourceRequest request = new SpaceResourceRequest(resourceId, 2);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        when(spaceResourceRepository
                .findBySpace_IdAndResource_Id(spaceId, resourceId))
                .thenReturn(Optional.empty());

        spaceResourceService.addOrUpdate(spaceId, request);

        verify(spaceResourceRepository).save(any(SpaceResource.class));
    }

    @Test
    void shouldUpdateQuantityWhenAssociationAlreadyExists() {

        SpaceResourceRequest request = new SpaceResourceRequest(resourceId, 5);

        SpaceResource association = new SpaceResource(space, resource, 2);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        when(spaceResourceRepository
                .findBySpace_IdAndResource_Id(spaceId, resourceId))
                .thenReturn(Optional.of(association));

        spaceResourceService.addOrUpdate(spaceId, request);

        assertEquals(5, association.getQuantity());

        verify(spaceResourceRepository).save(association);
    }

    @Test
    void shouldThrowExceptionWhenSpaceDoesNotExist() {

        SpaceResourceRequest request = new SpaceResourceRequest(resourceId, 2);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.empty());

        assertThrows(
                NoSuchElementException.class,
                () -> spaceResourceService.addOrUpdate(spaceId, request));

        verify(resourceRepository, never()).findById(any(UUID.class));
        verify(spaceResourceRepository, never()).save(any(SpaceResource.class));
    }

    @Test
    void shouldThrowExceptionWhenResourceDoesNotExist() {

        SpaceResourceRequest request = new SpaceResourceRequest(resourceId, 2);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.empty());

        assertThrows(
                NoSuchElementException.class,
                () -> spaceResourceService.addOrUpdate(spaceId, request));

        verify(spaceResourceRepository, never()).save(any(SpaceResource.class));
    }

    @Test
    void shouldThrowExceptionWhenResourceIsInactive() {

        resource.setActive(false);

        SpaceResourceRequest request = new SpaceResourceRequest(resourceId, 2);

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(resourceRepository.findById(resourceId))
                .thenReturn(Optional.of(resource));

        assertThrows(
                IllegalStateException.class,
                () -> spaceResourceService.addOrUpdate(spaceId, request));

        verify(spaceResourceRepository, never()).save(any(SpaceResource.class));
    }

    @Test
    void shouldFindAllResourcesAssociatedWithSpace() {

        SpaceResource association = new SpaceResource(space, resource, 2);

        when(spaceRepository.existsById(spaceId))
                .thenReturn(true);

        when(spaceResourceRepository.findAllBySpace_Id(spaceId))
                .thenReturn(List.of(association));

        List<SpaceResourceService.SpaceResourceResponse> response = spaceResourceService.findAll(spaceId);

        assertEquals(1, response.size());
        assertEquals(resourceId, response.get(0).resourceId());
        assertEquals("Projetor", response.get(0).resourceName());
        assertEquals(2, response.get(0).quantity());
    }

    @Test
    void shouldReturnEmptyListWhenSpaceHasNoResources() {

        when(spaceRepository.existsById(spaceId))
                .thenReturn(true);

        when(spaceResourceRepository.findAllBySpace_Id(spaceId))
                .thenReturn(List.of());

        List<SpaceResourceService.SpaceResourceResponse> response = spaceResourceService.findAll(spaceId);

        assertTrue(response.isEmpty());
    }

    @Test
    void shouldThrowExceptionWhenListingResourcesOfNonexistentSpace() {

        when(spaceRepository.existsById(spaceId))
                .thenReturn(false);

        assertThrows(
                NoSuchElementException.class,
                () -> spaceResourceService.findAll(spaceId));

        verify(spaceResourceRepository, never())
                .findAllBySpace_Id(any(UUID.class));
    }
}
