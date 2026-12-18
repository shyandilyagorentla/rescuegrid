package com.rescuegrid.controller;

import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.dto.incident.IncidentStatusHistoryResponse;
import com.rescuegrid.service.IncidentClosureService;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coordinator/incidents")
@PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
public class CoordinatorClosureController {

    private final IncidentClosureService service;

    public CoordinatorClosureController(
            IncidentClosureService service
    ) {
        this.service = service;
    }

    @PatchMapping("/{incidentId}/close")
    public IncidentResponse closeIncident(
            @PathVariable Long incidentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.closeIncident(
                incidentId,
                Long.valueOf(jwt.getSubject())
        );
    }

    @GetMapping("/{incidentId}/history")
    public List<IncidentStatusHistoryResponse> getHistory(
            @PathVariable Long incidentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.getHistory(
                incidentId,
                Long.valueOf(jwt.getSubject())
        );
    }
}
