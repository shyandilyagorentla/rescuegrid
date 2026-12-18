package com.rescuegrid.repository;

import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.IncidentClosureService;

import jakarta.persistence.EntityManager;

import java.util.List;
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
class IncidentClosureIntegrationTest {

    @Autowired
    AppUserRepository users;

    @Autowired
    IncidentRepository incidents;

    @Autowired
    IncidentStatusHistoryRepository history;

    @Autowired
    IncidentClosureService service;

    @Autowired
    EntityManager entityManager;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Closure Test " + role,
                        "closure-" + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void closingResolvedIncidentPersistsHistory() {
        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);

        Incident incident = new Incident(
                "Synthetic resolved incident",
                "Simulated incident ready for closure testing.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                citizen
        );

        incident.setStatus(IncidentStatus.RESOLVED);
        incident = incidents.saveAndFlush(incident);

        Long incidentId = incident.getId();
        Long coordinatorId = coordinator.getId();

        entityManager.flush();
        entityManager.clear();

        IncidentResponse closed = service.closeIncident(
                incidentId,
                coordinatorId
        );

        assertEquals(
                IncidentStatus.CLOSED,
                closed.status()
        );

        assertEquals(
                IncidentStatus.CLOSED,
                incidents.findById(incidentId)
                        .orElseThrow()
                        .getStatus()
        );

        List<IncidentStatusHistory> records =
                history.findByIncidentIdOrderByIdAsc(
                        incidentId
                );

        assertEquals(1, records.size());
        assertEquals(
                coordinatorId,
                records.get(0).getChangedById()
        );
        assertEquals(
                IncidentStatus.RESOLVED,
                records.get(0).getPreviousStatus()
        );
        assertEquals(
                IncidentStatus.CLOSED,
                records.get(0).getNewStatus()
        );
        assertNotNull(records.get(0).getChangedAt());

        ResponseStatusException repeated = assertThrows(
                ResponseStatusException.class,
                () -> service.closeIncident(
                        incidentId,
                        coordinatorId
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                repeated.getStatusCode()
        );

        assertEquals(
                1,
                history.findByIncidentIdOrderByIdAsc(
                        incidentId
                ).size()
        );
    }
}
