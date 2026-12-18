package com.rescuegrid.service;

import com.rescuegrid.dto.admin.AdminUserResponse;
import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentAssignmentRepository;
import com.rescuegrid.repository.AdminAccessAuditRepository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminUserManagementService {

    private final AppUserRepository userRepository;

    private final IncidentAssignmentRepository assignmentRepository;

    private final AdminAccessAuditRepository auditRepository;

    public AdminUserManagementService(
            AppUserRepository userRepository,
            IncidentAssignmentRepository assignmentRepository,
            AdminAccessAuditRepository auditRepository
    ) {
        this.userRepository = userRepository;
        this.assignmentRepository = assignmentRepository;
        this.auditRepository = auditRepository;
    }

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> listUsers(
            Long administratorId,
            int page,
            int size
    ) {
        requireAdministrator(administratorId);

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page must be nonnegative and size must be 1-100"
            );
        }

        return userRepository.findAll(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("id").descending()
                )
        ).map(this::toResponse);
    }

    @Transactional
    public AdminUserResponse updateAccess(
            Long administratorId,
            Long userId,
            UpdateUserAccessRequest request
    ) {
        requireAdministrator(administratorId);

        if (request == null
                || request.role() == null
                || request.enabled() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Role and enabled status are required"
            );
        }

        AppUser user = userRepository
                .findByIdForUpdate(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        if (user.getRole() == Role.ADMIN
                || request.role() == Role.ADMIN) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator accounts are protected"
            );
        }

        Role previousRole = user.getRole();
        boolean previousEnabled = user.isEnabled();

        boolean roleChanging =
                previousRole != request.role();

        boolean disabling =
                previousEnabled && !request.enabled();

        if (previousRole == Role.RESPONDER
                && (roleChanging || disabling)) {

            boolean hasActiveMissions =
                    assignmentRepository
                            .existsByResponder_IdAndIncident_StatusIn(
                                    userId,
                                    List.of(
                                            IncidentStatus.ASSIGNED,
                                            IncidentStatus.IN_PROGRESS
                                    )
                            );

            if (hasActiveMissions) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Responder has active mission assignments"
                );
            }
        }

        // Avoid unnecessary updates and duplicate audit records.
        if (!roleChanging
                && previousEnabled == request.enabled()) {
            return toResponse(user);
        }

        user.setRole(request.role());
        user.setEnabled(request.enabled());

        AppUser saved = userRepository.saveAndFlush(user);

        // Persist the audit event in the same transaction.
        auditRepository.recordChange(
                administratorId,
                userId,
                previousRole,
                previousEnabled,
                saved.getRole(),
                saved.isEnabled()
        );

        return toResponse(saved);
    }

    private void requireAdministrator(Long userId) {

        AppUser administrator =
                userRepository.findById(userId)
                        .filter(AppUser::isEnabled)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Administrator required"
                                )
                        );

        if (administrator.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator required"
            );
        }
    }

    private AdminUserResponse toResponse(AppUser user) {

        return new AdminUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isEnabled(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
