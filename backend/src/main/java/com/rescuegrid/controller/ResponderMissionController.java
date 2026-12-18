package com.rescuegrid.controller;

import com.rescuegrid.dto.mission.MissionProgressResponse;
import com.rescuegrid.dto.mission.UpdateMissionStatusRequest;
import com.rescuegrid.service.ResponderMissionService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/responder/assignments")
@PreAuthorize("hasRole('RESPONDER')")
public class ResponderMissionController {

    private final ResponderMissionService service;

    public ResponderMissionController(
            ResponderMissionService service
    ) {
        this.service = service;
    }

    @PatchMapping("/{assignmentId}/status")
    public MissionProgressResponse updateStatus(
            @PathVariable Long assignmentId,
            @Valid @RequestBody UpdateMissionStatusRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.updateMissionStatus(
                assignmentId,
                request,
                Long.valueOf(jwt.getSubject())
        );
    }
}
