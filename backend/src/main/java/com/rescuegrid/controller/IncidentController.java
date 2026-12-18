package com.rescuegrid.controller;

import com.rescuegrid.dto.incident.CreateIncidentRequest;
import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.service.IncidentService;

import jakarta.validation.Valid;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService incidentService;

    public IncidentController(IncidentService incidentService) {
        this.incidentService = incidentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<IncidentResponse> createIncident(
            @Valid @RequestBody CreateIncidentRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long citizenId = Long.valueOf(jwt.getSubject());

        IncidentResponse response = incidentService.create(
                request,
                citizenId
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public List<IncidentResponse> getMyIncidents(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long citizenId = Long.valueOf(jwt.getSubject());

        return incidentService.findMyIncidents(citizenId);
    }
}
