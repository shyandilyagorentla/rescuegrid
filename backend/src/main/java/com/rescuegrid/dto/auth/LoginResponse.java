package com.rescuegrid.dto.auth;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        RegisteredUserResponse user
) {
}
