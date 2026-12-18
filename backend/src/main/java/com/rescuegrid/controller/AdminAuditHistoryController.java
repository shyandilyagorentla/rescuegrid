package com.rescuegrid.controller;

import com.rescuegrid.service.AdminAuditHistoryService;
import com.rescuegrid.service.AdminAuditHistoryService.AuditPageResponse;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/audit")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAuditHistoryController {

    private final AdminAuditHistoryService service;

    public AdminAuditHistoryController(
            AdminAuditHistoryService service
    ) {
        this.service = service;
    }

    @GetMapping("/access")
    public AuditPageResponse getHistory(
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.getHistory(
                Long.valueOf(jwt.getSubject()),
                userId,
                page,
                size
        );
    }
}
