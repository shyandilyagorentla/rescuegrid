package com.rescuegrid.controller;

import com.rescuegrid.dto.auth.RegisteredUserResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.repository.AppUserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AppUserRepository repository;

    public UserController(AppUserRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/me")
    public RegisteredUserResponse me(
            @AuthenticationPrincipal Jwt jwt
    ) {

        Long id = Long.valueOf(jwt.getSubject());

        AppUser user = repository.findById(id)
                .filter(AppUser::isEnabled)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED
                        )
                );

        return new RegisteredUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
