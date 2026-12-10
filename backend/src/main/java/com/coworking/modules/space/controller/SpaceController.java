
package com.coworking.modules.space.controller;

import com.coworking.modules.space.dto.SpaceRequest;
import com.coworking.modules.space.dto.SpaceResponse;
import com.coworking.modules.space.service.SpaceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/spaces")
public class SpaceController {

    private final SpaceService spaceService;

    public SpaceController(SpaceService spaceService) {
        this.spaceService = spaceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SpaceResponse create(
            @Valid @RequestBody SpaceRequest request) {

        return spaceService.create(request);
    }

    @GetMapping
    public List<SpaceResponse> findAll(
            @RequestParam(defaultValue = "false") boolean activeOnly) {

        return spaceService.findAll(activeOnly);
    }

    @GetMapping("/{id}")
    public SpaceResponse findById(@PathVariable UUID id) {
        return spaceService.findById(id);
    }

    @PutMapping("/{id}")
    public SpaceResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody SpaceRequest request) {

        return spaceService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public SpaceResponse updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody ActiveRequest request) {

        return spaceService.updateStatus(id, request.active());
    }

    public record ActiveRequest(
            @jakarta.validation.constraints.NotNull(message = "O campo active é obrigatório") Boolean active) {
    }
}
