package com.rescuegrid.service;

import com.rescuegrid.dto.admin.AdminUserResponse;
import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.AdminAccessAuditRepository;
import com.rescuegrid.repository.IncidentAssignmentRepository;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminUserManagementServiceTest {

    @Mock
    private AppUserRepository userRepository;

    @Mock
    private IncidentAssignmentRepository assignmentRepository;

    @Mock
    private AdminAccessAuditRepository auditRepository;

    private AdminUserManagementService service;

    @BeforeEach
    void setUp() {
        service = new AdminUserManagementService(
                userRepository,
                assignmentRepository,
                auditRepository
        );
    }

    private AppUser createUser(Role role) {
        return new AppUser(
                "Test User",
                "test@example.com",
                "password-hash",
                role
        );
    }

    private void mockAdministrator() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(
                        createUser(Role.ADMIN)
                ));
    }

    @Test
    void administratorCanChangeUserRole() {

        mockAdministrator();

        AppUser citizen = createUser(Role.CITIZEN);

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(citizen));

        when(userRepository.saveAndFlush(citizen))
                .thenReturn(citizen);

        AdminUserResponse result = service.updateAccess(
                1L,
                2L,
                new UpdateUserAccessRequest(
                        Role.COORDINATOR,
                        true
                )
        );

        assertEquals(Role.COORDINATOR, result.role());
        assertTrue(result.enabled());
    }

    @Test
    void administratorCanDisableCitizen() {

        mockAdministrator();

        AppUser citizen = createUser(Role.CITIZEN);

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(citizen));

        when(userRepository.saveAndFlush(citizen))
                .thenReturn(citizen);

        AdminUserResponse result = service.updateAccess(
                1L,
                2L,
                new UpdateUserAccessRequest(
                        Role.CITIZEN,
                        false
                )
        );

        assertFalse(result.enabled());
    }

    @Test
    void citizenCannotManageUsers() {

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(
                        createUser(Role.CITIZEN)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.updateAccess(
                                1L,
                                2L,
                                new UpdateUserAccessRequest(
                                        Role.RESPONDER,
                                        true
                                )
                        )
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }

    @Test
    void administratorAccountCannotBeDisabled() {

        mockAdministrator();

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(
                        createUser(Role.ADMIN)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.updateAccess(
                                1L,
                                2L,
                                new UpdateUserAccessRequest(
                                        Role.ADMIN,
                                        false
                                )
                        )
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }

    @Test
    void userCannotBePromotedToAdministrator() {

        mockAdministrator();

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(
                        createUser(Role.CITIZEN)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.updateAccess(
                                1L,
                                2L,
                                new UpdateUserAccessRequest(
                                        Role.ADMIN,
                                        true
                                )
                        )
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }

    @Test
    void responderWithActiveMissionsCannotBeDisabled() {

        mockAdministrator();

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(
                        createUser(Role.RESPONDER)
                ));

        when(assignmentRepository
                .existsByResponder_IdAndIncident_StatusIn(
                        eq(2L),
                        anyCollection()
                ))
                .thenReturn(true);

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.updateAccess(
                                1L,
                                2L,
                                new UpdateUserAccessRequest(
                                        Role.RESPONDER,
                                        false
                                )
                        )
                );

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode()
        );

        verify(userRepository, never())
                .saveAndFlush(any(AppUser.class));
    }
}
