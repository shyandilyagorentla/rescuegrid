package com.rescuegrid.repository;

import com.rescuegrid.dto.admin.UpdateUserAccessRequest;
import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.enums.Role;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.service.AdminUserManagementService;
import com.rescuegrid.service.IncidentAssignmentService;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class ResponderConcurrencyIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentAssignmentRepository assignments;

    @Autowired
    private IncidentAssignmentService assignmentService;

    @Autowired
    private AdminUserManagementService adminService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private JdbcTemplate jdbc;

    private TransactionTemplate tx;

    private Fixture fixture;

    private record Fixture(
            Long administratorId,
            Long coordinatorId,
            Long responderId,
            Long citizenId,
            Long incidentId
    ) {
    }

    @BeforeEach
    void setUp() {

        tx = new TransactionTemplate(transactionManager);

        tx.setIsolationLevel(
                TransactionDefinition.ISOLATION_READ_COMMITTED
        );

        fixture = tx.execute(status -> {

            AppUser admin = createUser(Role.ADMIN);
            AppUser coordinator = createUser(Role.COORDINATOR);
            AppUser responder = createUser(Role.RESPONDER);
            AppUser citizen = createUser(Role.CITIZEN);

            Incident incident = new Incident(
                    "TEST ONLY - Concurrent assignment",
                    "Synthetic transaction concurrency test.",
                    "Synthetic Test Area - No Dispatch",
                    null,
                    null,
                    IncidentSeverity.HIGH,
                    citizen
            );

            incident.setStatus(IncidentStatus.VERIFIED);

            Incident saved = incidents.saveAndFlush(incident);

            return new Fixture(
                    admin.getId(),
                    coordinator.getId(),
                    responder.getId(),
                    citizen.getId(),
                    saved.getId()
            );
        });

        assertNotNull(fixture);
    }

    private AppUser createUser(Role role) {

        return users.saveAndFlush(
                new AppUser(
                        "Concurrency Test " + role.name(),
                        UUID.randomUUID() + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    private void assignResponder() {

        assignmentService.assignIncident(
                fixture.incidentId(),
                new AssignIncidentRequest(
                        fixture.responderId()
                ),
                fixture.coordinatorId()
        );
    }

    private void disableResponder() {

        adminService.updateAccess(
                fixture.administratorId(),
                fixture.responderId(),
                new UpdateUserAccessRequest(
                        Role.RESPONDER,
                        false
                )
        );
    }

    private int backendPid() {

        Integer pid = jdbc.queryForObject(
                "SELECT pg_backend_pid()",
                Integer.class
        );

        assertNotNull(pid);

        return pid;
    }

    private void awaitBlocked(
            int holderPid,
            int waitingPid
    ) {

        long deadline =
                System.nanoTime()
                + TimeUnit.SECONDS.toNanos(8);

        while (System.nanoTime() < deadline) {

            Boolean blocked = jdbc.queryForObject(
                    "SELECT ? = ANY(pg_blocking_pids(?))",
                    Boolean.class,
                    holderPid,
                    waitingPid
            );

            if (Boolean.TRUE.equals(blocked)) {
                return;
            }

            try {
                Thread.sleep(50);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new AssertionError(exception);
            }
        }

        fail("Second transaction did not wait for the row lock.");
    }

    private int runConcurrentOperations(
            Runnable firstOperation,
            Runnable secondOperation
    ) throws Exception {

        CompletableFuture<Integer> waitingPid =
                new CompletableFuture<>();

        try (ExecutorService executor =
                     Executors.newSingleThreadExecutor()) {

            Future<Integer> result = tx.execute(status -> {

                int holderPid = backendPid();

                firstOperation.run();

                Future<Integer> pending = executor.submit(() -> {

                    try {
                        tx.executeWithoutResult(otherStatus -> {

                            jdbc.execute(
                                    "SET LOCAL lock_timeout = '15s'"
                            );

                            waitingPid.complete(backendPid());

                            secondOperation.run();
                        });

                        return 200;

                    } catch (ResponseStatusException exception) {

                        return exception.getStatusCode().value();
                    }
                });

                try {
                    awaitBlocked(
                            holderPid,
                            waitingPid.get(
                                    5,
                                    TimeUnit.SECONDS
                            )
                    );
                } catch (Exception exception) {
                    throw new AssertionError(exception);
                }

                // The first transaction commits after
                // PostgreSQL confirms the second is blocked.

                return pending;
            });

            assertNotNull(result);

            return result.get(20, TimeUnit.SECONDS);
        }
    }

    @Test
    void assignmentFirstShouldPreventResponderDeactivation()
            throws Exception {

        int result = runConcurrentOperations(
                this::assignResponder,
                this::disableResponder
        );

        assertEquals(409, result);

        assertTrue(
                users.findById(fixture.responderId())
                        .orElseThrow()
                        .isEnabled()
        );

        assertTrue(
                assignments.existsByIncident_Id(
                        fixture.incidentId()
                )
        );

        assertEquals(
                IncidentStatus.ASSIGNED,
                incidents.findById(fixture.incidentId())
                        .orElseThrow()
                        .getStatus()
        );
    }

    @Test
    void deactivationFirstShouldPreventResponderAssignment()
            throws Exception {

        int result = runConcurrentOperations(
                this::disableResponder,
                this::assignResponder
        );

        assertEquals(400, result);

        assertFalse(
                users.findById(fixture.responderId())
                        .orElseThrow()
                        .isEnabled()
        );

        assertFalse(
                assignments.existsByIncident_Id(
                        fixture.incidentId()
                )
        );

        assertEquals(
                IncidentStatus.VERIFIED,
                incidents.findById(fixture.incidentId())
                        .orElseThrow()
                        .getStatus()
        );
    }

    @AfterEach
    void cleanUp() {

        if (fixture == null) {
            return;
        }

        tx.executeWithoutResult(status -> {

            jdbc.update(
                    """
                    DELETE FROM admin_user_access_audit
                    WHERE user_id = ?
                    """,
                    fixture.responderId()
            );

            jdbc.update(
                    """
                    DELETE FROM incident_status_history
                    WHERE incident_id = ?
                    """,
                    fixture.incidentId()
            );

            assignments.findByIncident_Id(
                    fixture.incidentId()
            ).ifPresent(assignments::delete);

            assignments.flush();

            incidents.deleteById(fixture.incidentId());
            incidents.flush();

            users.deleteAllById(
                    List.of(
                            fixture.administratorId(),
                            fixture.coordinatorId(),
                            fixture.responderId(),
                            fixture.citizenId()
                    )
            );

            users.flush();
        });
    }
}
