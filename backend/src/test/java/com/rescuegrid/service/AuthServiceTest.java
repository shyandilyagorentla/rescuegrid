package com.rescuegrid.service;

import com.rescuegrid.dto.auth.RegisterRequest;
import com.rescuegrid.dto.auth.RegisteredUserResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AppUserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthService authService;

    @Test
    void registrationMustAlwaysCreateCitizen() {

        RegisterRequest request = new RegisterRequest(
                " Test Citizen ",
                "CITIZEN@EXAMPLE.COM",
                "StrongPassword123"
        );

        when(userRepository.existsByEmailIgnoreCase(
                "citizen@example.com"
        )).thenReturn(false);

        when(passwordEncoder.encode(
                "StrongPassword123"
        )).thenReturn("bcrypt-test-hash");

        when(userRepository.saveAndFlush(any(AppUser.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0)
                );

        RegisteredUserResponse result =
                authService.register(request);

        assertEquals(Role.CITIZEN, result.role());
        assertEquals("citizen@example.com", result.email());
        assertEquals("Test Citizen", result.fullName());

        verify(userRepository).saveAndFlush(
                argThat(user ->
                        user.getRole() == Role.CITIZEN
                                && user.getPasswordHash()
                                .equals("bcrypt-test-hash")
                )
        );
    }

    @Test
    void duplicateEmailMustBeRejected() {

        RegisterRequest request = new RegisterRequest(
                "Existing Citizen",
                "existing@example.com",
                "StrongPassword123"
        );

        when(userRepository.existsByEmailIgnoreCase(
                "existing@example.com"
        )).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> authService.register(request)
        );

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode()
        );

        verify(userRepository, never())
                .saveAndFlush(any(AppUser.class));
    }
}
