package com.rescuegrid.service;

import com.rescuegrid.dto.auth.LoginRequest;
import com.rescuegrid.dto.auth.LoginResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.security.JwtService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthLoginServiceTest {

    @Mock
    private AppUserRepository repository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                repository,
                passwordEncoder,
                jwtService
        );
    }

    private AppUser createCitizen() {
        return new AppUser(
                "Test Citizen",
                "citizen@example.com",
                "bcrypt-hash",
                Role.CITIZEN
        );
    }

    @Test
    void validCredentialsShouldReturnJwt() {

        AppUser user = createCitizen();

        when(repository.findByEmailIgnoreCase(
                "citizen@example.com"
        )).thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "CorrectPassword123!",
                "bcrypt-hash"
        )).thenReturn(true);

        when(jwtService.issueToken(user))
                .thenReturn(
                        new JwtService.IssuedToken(
                                "test.jwt.token",
                                86400
                        )
                );

        LoginResponse response = authService.login(
                new LoginRequest(
                        "CITIZEN@EXAMPLE.COM",
                        "CorrectPassword123!"
                )
        );

        assertEquals(
                "test.jwt.token",
                response.accessToken()
        );

        assertEquals("Bearer", response.tokenType());
        assertEquals(86400, response.expiresIn());
        assertEquals(Role.CITIZEN, response.user().role());

        verify(jwtService).issueToken(user);
    }

    @Test
    void wrongPasswordShouldBeRejected() {

        AppUser user = createCitizen();

        when(repository.findByEmailIgnoreCase(
                "citizen@example.com"
        )).thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "WrongPassword",
                "bcrypt-hash"
        )).thenReturn(false);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> authService.login(
                                new LoginRequest(
                                        "citizen@example.com",
                                        "WrongPassword"
                                )
                        )
                );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );

        verifyNoInteractions(jwtService);
    }

    @Test
    void disabledAccountShouldBeRejected() {

        AppUser user = createCitizen();
        user.setEnabled(false);

        when(repository.findByEmailIgnoreCase(
                "citizen@example.com"
        )).thenReturn(Optional.of(user));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> authService.login(
                                new LoginRequest(
                                        "citizen@example.com",
                                        "CorrectPassword123!"
                                )
                        )
                );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );

        verifyNoInteractions(jwtService);
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void unknownEmailShouldBeRejected() {

        when(repository.findByEmailIgnoreCase(
                "unknown@example.com"
        )).thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> authService.login(
                                new LoginRequest(
                                        "unknown@example.com",
                                        "SomePassword123!"
                                )
                        )
                );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );

        verifyNoInteractions(jwtService);
        verifyNoInteractions(passwordEncoder);
    }
}
