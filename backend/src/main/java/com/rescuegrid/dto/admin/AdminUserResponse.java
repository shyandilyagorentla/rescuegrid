package com.rescuegrid.dto.admin;

import com.rescuegrid.enums.Role;
import java.time.Instant;

public record AdminUserResponse(
        Long id,
        String fullName,
        String email,
        Role role,
        boolean enabled,
        Instant createdAt,
        Instant updatedAt
) {
}
