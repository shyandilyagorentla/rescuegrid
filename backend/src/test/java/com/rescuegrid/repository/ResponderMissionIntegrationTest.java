package com.rescuegrid.repository;

import com.rescuegrid.dto.mission.MissionProgressResponse;
import com.rescuegrid.dto.mission.UpdateMissionStatusRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentAssignment;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.ResponderMissionService;

import jakarta.persistence.EntityManager;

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
class ResponderMissionIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentAssignmentRepository assignments;

    @Autowired
    private ResponderMissionService service;

    @Autowired
    private EntityManager entityManager;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Mission Integration " + role,
                        "mission-integration-"
                                + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void missionShouldProgressAndEnforceOwnership() {

        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);
        AppUser responder = createUser(Role.RESPONDER);
        AppUser otherResponder = createUser(Role.RESPONDER);

        Incident incident = new Incident(
                "Synthetic rescue progress test",
                "Testing persisted mission status transitions.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                citizen
        );

        incident.setStatus(IncidentStatus.ASSIGNED);
        incident = incidents.saveAndFlush(incident);

        IncidentAssignment assignment = assignments.saveAndFlush(
                new IncidentAssignment(
                        incident,
                        responder,
                        coordinator
                )
        );

        Long assignmentId = assignment.getId();
        Long incidentId = incident.getId();

        entityManager.flush();
        entityManager.clear();

        MissionProgressResponse started =
                service.updateMissionStatus(
                        assignmentId,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        responder.getId()
                );

        assertEquals(
                IncidentStatus.IN_PROGRESS,
                started.status()
        );

        assertEquals(
                IncidentStatus.IN_PROGRESS,
                incidents.findById(incidentId)
                        .orElseThrow()
                        .getStatus()
        );

        ResponseStatusException unauthorized = assertThrows(
                ResponseStatusException.class,
                () -> service.updateMissionStatus(
                        assignmentId,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.RESOLVED
                        ),
                        otherResponder.getId()
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                unauthorized.getStatusCode()
        );

        MissionProgressResponse resolved =
                service.updateMissionStatus(
                        assignmentId,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.RESOLVED
                        ),
                        responder.getId()
                );

        assertEquals(
                IncidentStatus.RESOLVED,
                resolved.status()
        );

        ResponseStatusException repeated = assertThrows(
                ResponseStatusException.class,
                () -> service.updateMissionStatus(
                        assignmentId,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.RESOLVED
                        ),
                        responder.getId()
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                repeated.getStatusCode()
        );

        assertEquals(
                IncidentStatus.RESOLVED,
                incidents.findById(incidentId)
                        .orElseThrow()
                        .getStatus()
        );

        assertTrue(
                assignments.existsByIncident_Id(incidentId)
        );
    }
}
