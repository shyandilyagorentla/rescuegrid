package com.rescuegrid.controller;

import com.rescuegrid.dto.admin.AdminUserResponse;
import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.service.AdminUserManagementService;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserManagementController {

    private final AdminUserManagementService service;

    public AdminUserManagementController(
            AdminUserManagementService service
    ) {
        this.service = service;
    }

    @GetMapping("/directory")
    public Page<AdminUserResponse> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.listUsers(
                Long.valueOf(jwt.getSubject()),
                page,
                size
        );
    }

    @PatchMapping("/{userId}/access")
    public AdminUserResponse updateAccess(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserAccessRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.updateAccess(
                Long.valueOf(jwt.getSubject()),
                userId,
                request
        );
    }
}
