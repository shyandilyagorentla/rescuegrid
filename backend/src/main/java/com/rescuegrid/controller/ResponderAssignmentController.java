package com.rescuegrid.controller;

import com.rescuegrid.dto.assignment.AssignmentPageResponse;
import com.rescuegrid.service.IncidentAssignmentService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/responder/assignments")
@PreAuthorize("hasRole('RESPONDER')")
public class ResponderAssignmentController {

    private final IncidentAssignmentService service;

    public ResponderAssignmentController(
            IncidentAssignmentService service
    ) {
        this.service = service;
    }

    @GetMapping("/my")
    public AssignmentPageResponse myAssignments(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.getMyAssignments(
                Long.valueOf(jwt.getSubject()),
                page,
                size
        );
    }
}
