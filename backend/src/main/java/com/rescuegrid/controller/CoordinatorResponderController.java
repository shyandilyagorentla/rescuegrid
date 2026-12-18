package com.rescuegrid.controller;

import com.rescuegrid.dto.assignment.ResponderSummaryResponse;
import com.rescuegrid.service.ResponderDirectoryService;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coordinator/responders")
@PreAuthorize("hasAnyRole('ADMIN', 'COORDINATOR')")
public class CoordinatorResponderController {

    private final ResponderDirectoryService service;

    public CoordinatorResponderController(
            ResponderDirectoryService service
    ) {
        this.service = service;
    }

    @GetMapping
    public List<ResponderSummaryResponse> listResponders(
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.listResponders(
                Long.valueOf(jwt.getSubject())
        );
    }
}
