package com.rescuegrid.controller;

import com.rescuegrid.dto.incident.IncidentStatusHistoryResponse;
import com.rescuegrid.service.CitizenIncidentHistoryService;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/incidents")
@PreAuthorize("hasRole('CITIZEN')")
public class CitizenIncidentHistoryController {

    private final CitizenIncidentHistoryService service;

    public CitizenIncidentHistoryController(
            CitizenIncidentHistoryService service
    ) {
        this.service = service;
    }

    @GetMapping("/{incidentId}/history")
    public List<IncidentStatusHistoryResponse> getHistory(
            @PathVariable Long incidentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.getMyIncidentHistory(
                incidentId,
                Long.valueOf(jwt.getSubject())
        );
    }
}
