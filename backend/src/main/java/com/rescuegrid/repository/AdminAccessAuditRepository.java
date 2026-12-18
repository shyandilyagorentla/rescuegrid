package com.rescuegrid.repository;

import com.rescuegrid.enums.Role;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AdminAccessAuditRepository {

    private final JdbcTemplate jdbcTemplate;

    public AdminAccessAuditRepository(
            JdbcTemplate jdbcTemplate
    ) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void recordChange(
            Long administratorId,
            Long userId,
            Role previousRole,
            boolean previousEnabled,
            Role newRole,
            boolean newEnabled
    ) {
        jdbcTemplate.update(
                """
                INSERT INTO admin_user_access_audit (
                    administrator_id,
                    user_id,
                    previous_role,
                    previous_enabled,
                    new_role,
                    new_enabled
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                administratorId,
                userId,
                previousRole.name(),
                previousEnabled,
                newRole.name(),
                newEnabled
        );
    }
}
