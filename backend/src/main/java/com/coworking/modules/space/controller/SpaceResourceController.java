
package com.coworking.modules.space.controller;

import com.coworking.modules.space.dto.SpaceResourceRequest;
import com.coworking.modules.space.service.SpaceResourceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/spaces/{spaceId}/resources")
public class SpaceResourceController {

    private final SpaceResourceService spaceResourceService;

    public SpaceResourceController(
            SpaceResourceService spaceResourceService) {
        this.spaceResourceService = spaceResourceService;
    }

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addOrUpdate(
            @PathVariable UUID spaceId,
            @Valid @RequestBody SpaceResourceRequest request) {

        spaceResourceService.addOrUpdate(spaceId, request);
    }

    @GetMapping
    public List<SpaceResourceService.SpaceResourceResponse> findAll(
            @PathVariable UUID spaceId) {

        return spaceResourceService.findAll(spaceId);
    }
}
