package com.rescuegrid.repository;

import com.rescuegrid.dto.incident.*;
import com.rescuegrid.entity.*;
import com.rescuegrid.enums.*;
import com.rescuegrid.service.CoordinatorIncidentService;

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
class IncidentReviewAuditIntegrationTest {

    @Autowired
    AppUserRepository users;

    @Autowired
    IncidentRepository incidents;

    @Autowired
    IncidentReviewAuditRepository audits;

    @Autowired
    CoordinatorIncidentService service;

    @Autowired
    EntityManager entityManager;

    @Test
    void successfulReviewCreatesOneAuditRecord() {

        AppUser citizen = users.saveAndFlush(
                new AppUser(
                        "Audit Test Citizen",
                        "audit-citizen-" + UUID.randomUUID()
                                + "@example.com",
                        "test-hash",
                        Role.CITIZEN
                )
        );

        AppUser coordinator = users.saveAndFlush(
                new AppUser(
                        "Audit Test Coordinator",
                        "audit-coordinator-" + UUID.randomUUID()
                                + "@example.com",
                        "test-hash",
                        Role.COORDINATOR
                )
        );

        Incident incident = incidents.saveAndFlush(
                new Incident(
                        "Synthetic rescue test incident",
                        "Testing database audit and review conflicts.",
                        "Synthetic Test Area",
                        null,
                        null,
                        IncidentSeverity.HIGH,
                        citizen
                )
        );

        Long incidentId = incident.getId();
        Long coordinatorId = coordinator.getId();

        entityManager.flush();
        entityManager.clear();

        IncidentResponse reviewed = service.reviewIncident(
                incidentId,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.VERIFY
                ),
                coordinatorId
        );

        assertEquals(
                IncidentStatus.VERIFIED,
                reviewed.status()
        );

        List<IncidentReviewAudit> history =
                audits.findByIncidentIdOrderByIdAsc(
                        incidentId
                );

        assertEquals(1, history.size());

        IncidentReviewAudit audit = history.get(0);

        assertEquals(coordinatorId, audit.getReviewerId());
        assertEquals(
                IncidentReviewDecision.VERIFY,
                audit.getDecision()
        );
        assertEquals(
                IncidentStatus.REPORTED,
                audit.getPreviousStatus()
        );
        assertEquals(
                IncidentStatus.VERIFIED,
                audit.getNewStatus()
        );
        assertNotNull(audit.getReviewedAt());

        ResponseStatusException secondReview = assertThrows(
                ResponseStatusException.class,
                () -> service.reviewIncident(
                        incidentId,
                        new ReviewIncidentRequest(
                                IncidentReviewDecision.REJECT
                        ),
                        coordinatorId
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                secondReview.getStatusCode()
        );

        assertEquals(
                1,
                audits.findByIncidentIdOrderByIdAsc(
                        incidentId
                ).size()
        );
    }
}
