package com.rescuegrid.service;

import com.rescuegrid.dto.admin.AdminAccessAuditResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminAuditHistoryService {

    private final JdbcTemplate jdbcTemplate;
    private final AppUserRepository users;

    public AdminAuditHistoryService(
            JdbcTemplate jdbcTemplate,
            AppUserRepository users
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public AuditPageResponse getHistory(
            Long administratorId,
            Long userId,
            int page,
            int size
    ) {
        AppUser administrator = users.findById(administratorId)
                .filter(AppUser::isEnabled)
                .orElseThrow(this::forbidden);

        if (administrator.getRole() != Role.ADMIN) {
            throw forbidden();
        }

        if (page < 0 || size < 1 || size > 100
                || (userId != null && userId <= 0)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination or user ID"
            );
        }

        String whereClause = userId == null
                ? ""
                : " WHERE user_id = ?";

        String countSql =
                "SELECT COUNT(*) FROM admin_user_access_audit"
                + whereClause;

        Long count = userId == null
                ? jdbcTemplate.queryForObject(countSql, Long.class)
                : jdbcTemplate.queryForObject(
                        countSql, Long.class, userId
                );

        long total = count == null ? 0 : count;

        String query = """
                SELECT id, administrator_id, user_id,
                       previous_role, new_role,
                       previous_enabled, new_enabled,
                       created_at
                FROM admin_user_access_audit
                """
                + whereClause
                + " ORDER BY created_at DESC, id DESC"
                + " LIMIT ? OFFSET ?";

        long offset = (long) page * size;

        Object[] arguments = userId == null
                ? new Object[]{size, offset}
                : new Object[]{userId, size, offset};

        List<AdminAccessAuditResponse> records =
                jdbcTemplate.query(
                        query,
                        (rs, rowNum) -> new AdminAccessAuditResponse(
                                rs.getLong("id"),
                                rs.getLong("administrator_id"),
                                rs.getLong("user_id"),
                                Role.valueOf(rs.getString("previous_role")),
                                Role.valueOf(rs.getString("new_role")),
                                rs.getBoolean("previous_enabled"),
                                rs.getBoolean("new_enabled"),
                                rs.getTimestamp("created_at").toInstant()
                        ),
                        arguments
                );

        return new AuditPageResponse(
                records,
                page,
                size,
                total,
                (long) Math.ceil((double) total / size)
        );
    }

    private ResponseStatusException forbidden() {
        return new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Administrator required"
        );
    }

    public record AuditPageResponse(
            List<AdminAccessAuditResponse> content,
            int page,
            int size,
            long totalElements,
            long totalPages
    ) {
    }
}
