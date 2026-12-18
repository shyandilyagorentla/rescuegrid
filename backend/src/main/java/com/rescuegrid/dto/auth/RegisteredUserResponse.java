package com.rescuegrid.dto.auth;

import com.rescuegrid.enums.Role;

public record RegisteredUserResponse(
        Long id,
        String fullName,
        String email,
        Role role
) {
}
