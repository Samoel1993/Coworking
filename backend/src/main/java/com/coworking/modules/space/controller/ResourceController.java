
package com.coworking.modules.space.controller;

import com.coworking.modules.space.dto.ResourceRequest;
import com.coworking.modules.space.dto.ResourceResponse;
import com.coworking.modules.space.service.ResourceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/resources")
public class ResourceController {

    private final ResourceService resourceService;

    public ResourceController(ResourceService resourceService) {
        this.resourceService = resourceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResourceResponse create(
            @Valid @RequestBody ResourceRequest request) {

        return resourceService.create(request);
    }

    @GetMapping
    public List<ResourceResponse> findAll(
            @RequestParam(defaultValue = "false") boolean activeOnly) {

        return resourceService.findAll(activeOnly);
    }

    @GetMapping("/{id}")
    public ResourceResponse findById(@PathVariable UUID id) {
        return resourceService.findById(id);
    }

    @PutMapping("/{id}")
    public ResourceResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody ResourceRequest request) {

        return resourceService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public ResourceResponse updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody ActiveRequest request) {

        return resourceService.updateStatus(id, request.active());
    }

    public record ActiveRequest(
            @NotNull(message = "O campo active é obrigatório") Boolean active) {
    }
}
