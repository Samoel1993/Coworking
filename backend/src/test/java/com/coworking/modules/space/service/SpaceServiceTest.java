
package com.coworking.modules.space.service;

import com.coworking.modules.space.dto.SpaceRequest;
import com.coworking.modules.space.dto.SpaceResponse;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceType;
import com.coworking.modules.space.repository.SpaceRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SpaceServiceTest {

    @Mock
    private SpaceRepository spaceRepository;

    @InjectMocks
    private SpaceService spaceService;

    private Space space;

    private UUID spaceId;

    @BeforeEach
    void setUp() {
        spaceId = UUID.randomUUID();

        space = new Space(
                "Sala Principal",
                "Sala para reuniões",
                SpaceType.MEETING_ROOM,
                "Primeiro andar");
    }

    @Test
    void shouldCreateSpaceSuccessfully() {

        SpaceRequest request = new SpaceRequest(
                "Sala Principal",
                "Sala para reuniões",
                SpaceType.MEETING_ROOM,
                "Primeiro andar");

        when(spaceRepository.existsByNameIgnoreCase("Sala Principal"))
                .thenReturn(false);

        when(spaceRepository.save(any(Space.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceResponse response = spaceService.create(request);

        assertNotNull(response);
        assertEquals("Sala Principal", response.name());
        assertEquals(SpaceType.MEETING_ROOM, response.type());
        assertTrue(response.active());

        verify(spaceRepository).save(any(Space.class));
    }

    @Test
    void shouldThrowExceptionWhenCreatingDuplicateSpace() {

        SpaceRequest request = new SpaceRequest(
                "Sala Principal",
                "Sala para reuniões",
                SpaceType.MEETING_ROOM,
                "Primeiro andar");

        when(spaceRepository.existsByNameIgnoreCase("Sala Principal"))
                .thenReturn(true);

        assertThrows(
                IllegalStateException.class,
                () -> spaceService.create(request));

        verify(spaceRepository, never()).save(any(Space.class));
    }

    @Test
    void shouldFindAllSpaces() {

        when(spaceRepository.findAllByOrderByNameAsc())
                .thenReturn(List.of(space));

        List<SpaceResponse> response = spaceService.findAll(false);

        assertEquals(1, response.size());
        assertEquals("Sala Principal", response.get(0).name());

        verify(spaceRepository).findAllByOrderByNameAsc();
    }

    @Test
    void shouldFindOnlyActiveSpaces() {

        when(spaceRepository.findAllByActiveTrueOrderByNameAsc())
                .thenReturn(List.of(space));

        List<SpaceResponse> response = spaceService.findAll(true);

        assertEquals(1, response.size());
        assertTrue(response.get(0).active());

        verify(spaceRepository).findAllByActiveTrueOrderByNameAsc();
    }

    @Test
    void shouldFindSpaceById() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        SpaceResponse response = spaceService.findById(spaceId);

        assertNotNull(response);
        assertEquals("Sala Principal", response.name());
    }

    @Test
    void shouldThrowExceptionWhenSpaceDoesNotExist() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.empty());

        assertThrows(
                java.util.NoSuchElementException.class,
                () -> spaceService.findById(spaceId));
    }

    @Test
    void shouldUpdateSpaceSuccessfully() {

        SpaceRequest request = new SpaceRequest(
                "Sala Atualizada",
                "Nova descrição",
                SpaceType.OFFICE,
                "Segundo andar");

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceRepository.existsByNameIgnoreCaseAndIdNot(
                "Sala Atualizada",
                spaceId)).thenReturn(false);

        when(spaceRepository.saveAndFlush(any(Space.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceResponse response = spaceService.update(spaceId, request);

        assertEquals("Sala Atualizada", response.name());
        assertEquals(SpaceType.OFFICE, response.type());
        assertEquals("Segundo andar", response.locationDescription());
    }

    @Test
    void shouldThrowExceptionWhenUpdatingToDuplicateName() {

        SpaceRequest request = new SpaceRequest(
                "Sala Existente",
                "Descrição",
                SpaceType.OFFICE,
                "Segundo andar");

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceRepository.existsByNameIgnoreCaseAndIdNot(
                "Sala Existente",
                spaceId)).thenReturn(true);

        assertThrows(
                IllegalStateException.class,
                () -> spaceService.update(spaceId, request));

        verify(spaceRepository, never()).saveAndFlush(any(Space.class));
    }

    @Test
    void shouldUpdateSpaceStatus() {

        when(spaceRepository.findById(spaceId))
                .thenReturn(Optional.of(space));

        when(spaceRepository.saveAndFlush(any(Space.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        SpaceResponse response = spaceService.updateStatus(spaceId, false);

        assertFalse(response.active());
    }
}
