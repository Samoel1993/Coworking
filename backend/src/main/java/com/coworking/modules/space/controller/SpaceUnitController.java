
package com.coworking.modules.space.controller;

import com.coworking.modules.space.dto.SpaceUnitRequest;
import com.coworking.modules.space.dto.SpaceUnitResponse;
import com.coworking.modules.space.entity.SpaceUnitStatus;
import com.coworking.modules.space.service.SpaceUnitService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class SpaceUnitController {

    private final SpaceUnitService spaceUnitService;

    public SpaceUnitController(SpaceUnitService spaceUnitService) {
        this.spaceUnitService = spaceUnitService;
    }

    @PostMapping("/spaces/{spaceId}/units")
    @ResponseStatus(HttpStatus.CREATED)
    public SpaceUnitResponse create(
            @PathVariable UUID spaceId,
            @Valid @RequestBody SpaceUnitRequest request) {

        return spaceUnitService.create(spaceId, request);
    }

    @GetMapping("/spaces/{spaceId}/units")
    public List<SpaceUnitResponse> findAll(
            @PathVariable UUID spaceId,
            @RequestParam(defaultValue = "false") boolean activeOnly) {

        return spaceUnitService.findAll(spaceId, activeOnly);
    }

    @GetMapping("/space-units/{id}")
    public SpaceUnitResponse findById(@PathVariable UUID id) {
        return spaceUnitService.findById(id);
    }

    @PutMapping("/space-units/{id}")
    public SpaceUnitResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody SpaceUnitRequest request) {

        return spaceUnitService.update(id, request);
    }

    @PatchMapping("/space-units/{id}/status")
    public SpaceUnitResponse updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody StatusRequest request) {

        return spaceUnitService.updateStatus(id, request.status());
    }

    @PatchMapping("/space-units/{id}/active")
    public SpaceUnitResponse updateActive(
            @PathVariable UUID id,
            @RequestBody ActiveRequest request) {

        return spaceUnitService.updateActive(id, request.active());
    }

    public record StatusRequest(
            @jakarta.validation.constraints.NotNull(message = "O status é obrigatório") SpaceUnitStatus status) {
    }

    public record ActiveRequest(boolean active) {
    }
}
