package com.rescuegrid.security;

import com.rescuegrid.config.SecurityConfig;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.jwt.Jwt;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RoleAuthorizationTest {

    private Jwt jwt(String subject) {
        return Jwt.withTokenValue("test-token")
                .header("alg", "HS256")
                .subject(subject)
                .build();
    }

    private void assertRoleMapped(Role role) {

        AppUserRepository repository =
                mock(AppUserRepository.class);

        AppUser user = new AppUser(
                "Test User",
                "test@example.com",
                "hashed-password",
                role
        );

        when(repository.findById(7L))
                .thenReturn(Optional.of(user));

        Converter<Jwt, AbstractAuthenticationToken> converter =
                new SecurityConfig()
                        .jwtAuthenticationConverter(repository);

        AbstractAuthenticationToken authentication =
                converter.convert(jwt("7"));

        assertNotNull(authentication);

        assertEquals(
                "test@example.com",
                authentication.getName()
        );

        assertEquals(
                1,
                authentication.getAuthorities().size()
        );

        assertTrue(
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(authority ->
                                authority.getAuthority().equals(
                                        "ROLE_" + role.name()
                                )
                        )
        );
    }

    @Test
    void adminRoleShouldBeMapped() {
        assertRoleMapped(Role.ADMIN);
    }

    @Test
    void coordinatorRoleShouldBeMapped() {
        assertRoleMapped(Role.COORDINATOR);
    }

    @Test
    void responderRoleShouldBeMapped() {
        assertRoleMapped(Role.RESPONDER);
    }

    @Test
    void citizenRoleShouldBeMapped() {
        assertRoleMapped(Role.CITIZEN);
    }

    @Test
    void disabledUserShouldBeRejected() {

        AppUserRepository repository =
                mock(AppUserRepository.class);

        AppUser user = new AppUser(
                "Disabled User",
                "disabled@example.com",
                "hashed-password",
                Role.CITIZEN
        );

        user.setEnabled(false);

        when(repository.findById(7L))
                .thenReturn(Optional.of(user));

        var converter = new SecurityConfig()
                .jwtAuthenticationConverter(repository);

        assertThrows(
                OAuth2AuthenticationException.class,
                () -> converter.convert(jwt("7"))
        );
    }

    @Test
    void deletedUserShouldBeRejected() {

        AppUserRepository repository =
                mock(AppUserRepository.class);

        when(repository.findById(7L))
                .thenReturn(Optional.empty());

        var converter = new SecurityConfig()
                .jwtAuthenticationConverter(repository);

        assertThrows(
                OAuth2AuthenticationException.class,
                () -> converter.convert(jwt("7"))
        );
    }

    @Test
    void invalidSubjectShouldBeRejected() {

        AppUserRepository repository =
                mock(AppUserRepository.class);

        var converter = new SecurityConfig()
                .jwtAuthenticationConverter(repository);

        assertThrows(
                OAuth2AuthenticationException.class,
                () -> converter.convert(jwt("invalid-id"))
        );

        verifyNoInteractions(repository);
    }
}
