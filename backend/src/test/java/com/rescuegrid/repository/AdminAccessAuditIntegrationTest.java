package com.rescuegrid.repository;

import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.AdminUserManagementService;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AdminAccessAuditIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private AdminUserManagementService service;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private AppUser createUser(Role role) {

        return users.saveAndFlush(
                new AppUser(
                        "Audit Test " + role.name(),
                        UUID.randomUUID() + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void accountAccessChangeShouldCreateAuditRecord() {

        AppUser administrator = createUser(Role.ADMIN);
        AppUser citizen = createUser(Role.CITIZEN);

        service.updateAccess(
                administrator.getId(),
                citizen.getId(),
                new UpdateUserAccessRequest(
                        Role.COORDINATOR,
                        false
                )
        );

        Map<String, Object> audit = jdbcTemplate.queryForMap(
                """
                SELECT *
                FROM admin_user_access_audit
                WHERE administrator_id = ?
                  AND user_id = ?
                """,
                administrator.getId(),
                citizen.getId()
        );

        assertEquals("CITIZEN", audit.get("previous_role"));
        assertEquals("COORDINATOR", audit.get("new_role"));

        assertEquals(true, audit.get("previous_enabled"));
        assertEquals(false, audit.get("new_enabled"));

        assertNotNull(audit.get("created_at"));

        // Repeating the same request must not create a new event.
        service.updateAccess(
                administrator.getId(),
                citizen.getId(),
                new UpdateUserAccessRequest(
                        Role.COORDINATOR,
                        false
                )
        );

        Long count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM admin_user_access_audit
                WHERE administrator_id = ?
                  AND user_id = ?
                """,
                Long.class,
                administrator.getId(),
                citizen.getId()
        );

        assertNotNull(count);
        assertEquals(1L, count.longValue());
    }
}
