package com.rescuegrid.controller;

import com.rescuegrid.dto.incident.*;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.service.CoordinatorIncidentService;

import jakarta.validation.Valid;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/coordinator/incidents")
@PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
public class CoordinatorIncidentController {

    private final CoordinatorIncidentService service;

    public CoordinatorIncidentController(
            CoordinatorIncidentService service
    ) {
        this.service = service;
    }

    @GetMapping
    public IncidentPageResponse listIncidents(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) IncidentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.listIncidents(
                Long.valueOf(jwt.getSubject()),
                status,
                page,
                size
        );
    }

    @PatchMapping("/{id}/review")
    public IncidentResponse reviewIncident(
            @PathVariable Long id,
            @Valid @RequestBody ReviewIncidentRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.reviewIncident(
                id,
                request,
                Long.valueOf(jwt.getSubject())
        );
    }

    @GetMapping("/{id}/reviews")
    public List<IncidentReviewAuditResponse> reviewHistory(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.reviewHistory(
                id,
                Long.valueOf(jwt.getSubject())
        );
    }
}
