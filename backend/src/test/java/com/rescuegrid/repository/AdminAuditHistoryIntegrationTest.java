package com.rescuegrid.repository;

import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.AdminUserManagementService;
import com.rescuegrid.service.AdminAuditHistoryService;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AdminAuditHistoryIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private AdminUserManagementService management;

    @Autowired
    private AdminAuditHistoryService history;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Audit History Test",
                        UUID.randomUUID() + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void administratorCanRetrieveFilteredAuditHistory() {

        AppUser admin = createUser(Role.ADMIN);
        AppUser citizen = createUser(Role.CITIZEN);

        management.updateAccess(
                admin.getId(),
                citizen.getId(),
                new UpdateUserAccessRequest(
                        Role.COORDINATOR,
                        true
                )
        );

        management.updateAccess(
                admin.getId(),
                citizen.getId(),
                new UpdateUserAccessRequest(
                        Role.COORDINATOR,
                        false
                )
        );

        var result = history.getHistory(
                admin.getId(),
                citizen.getId(),
                0,
                1
        );

        assertEquals(2L, result.totalElements());
        assertEquals(2L, result.totalPages());
        assertEquals(1, result.content().size());

        var event = result.content().getFirst();

        assertEquals(citizen.getId(), event.userId());
        assertEquals(admin.getId(), event.administratorId());
        assertEquals(Role.COORDINATOR, event.newRole());
        assertFalse(event.newEnabled());

        var secondPage = history.getHistory(
                admin.getId(),
                citizen.getId(),
                1,
                1
        );

        assertEquals(
                Role.CITIZEN,
                secondPage.content().getFirst().previousRole()
        );
    }

    @Test
    void citizenCannotRetrieveAdministrativeHistory() {

        AppUser citizen = createUser(Role.CITIZEN);

        var error = assertThrows(
                ResponseStatusException.class,
                () -> history.getHistory(
                        citizen.getId(),
                        null,
                        0,
                        20
                )
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatusCode()
        );
    }

    @Test
    void invalidPaginationShouldBeRejected() {

        AppUser admin = createUser(Role.ADMIN);

        var error = assertThrows(
                ResponseStatusException.class,
                () -> history.getHistory(
                        admin.getId(),
                        null,
                        0,
                        101
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                error.getStatusCode()
        );
    }
}
