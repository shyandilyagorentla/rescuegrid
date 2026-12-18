package com.rescuegrid.controller;

import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.dto.assignment.IncidentAssignmentResponse;
import com.rescuegrid.service.IncidentAssignmentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coordinator/incidents")
@PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
public class CoordinatorAssignmentController {

    private final IncidentAssignmentService service;

    public CoordinatorAssignmentController(
            IncidentAssignmentService service
    ) {
        this.service = service;
    }

    @PostMapping("/{incidentId}/assign")
    public ResponseEntity<IncidentAssignmentResponse> assign(
            @PathVariable Long incidentId,
            @Valid @RequestBody AssignIncidentRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        IncidentAssignmentResponse response =
                service.assignIncident(
                        incidentId,
                        request,
                        Long.valueOf(jwt.getSubject())
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/{incidentId}/assignment")
    public IncidentAssignmentResponse getAssignment(
            @PathVariable Long incidentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.getIncidentAssignment(
                incidentId,
                Long.valueOf(jwt.getSubject())
        );
    }
}
