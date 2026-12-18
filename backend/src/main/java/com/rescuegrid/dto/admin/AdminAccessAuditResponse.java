package com.rescuegrid.dto.admin;

import com.rescuegrid.enums.Role;
import java.time.Instant;

public record AdminAccessAuditResponse(
        Long id,
        Long administratorId,
        Long userId,
        Role previousRole,
        Role newRole,
        boolean previousEnabled,
        boolean newEnabled,
        Instant createdAt
) {
}
