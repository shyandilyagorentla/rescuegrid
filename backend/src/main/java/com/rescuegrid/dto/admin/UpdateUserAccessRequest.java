package com.rescuegrid.dto.admin;

import com.rescuegrid.enums.Role;
import jakarta.validation.constraints.NotNull;

public record UpdateUserAccessRequest(
        @NotNull Role role,
        @NotNull Boolean enabled
) {
}
