package com.rescuegrid.repository;

import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.dto.assignment.IncidentAssignmentResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentAssignment;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.IncidentAssignmentService;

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
class IncidentAssignmentServiceIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentAssignmentRepository assignments;

    @Autowired
    private IncidentAssignmentService service;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Assignment Integration " + role,
                        "assignment-integration-"
                                + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void assignmentShouldPersistAndPreventReassignment() {

        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);
        AppUser responder = createUser(Role.RESPONDER);

        Incident incident = new Incident(
                "Synthetic assignment integration test",
                "Simulated emergency to verify assignment persistence.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                citizen
        );

        incident.setStatus(IncidentStatus.VERIFIED);
        incident = incidents.saveAndFlush(incident);

        Long incidentId = incident.getId();

        IncidentAssignmentResponse result =
                service.assignIncident(
                        incidentId,
                        new AssignIncidentRequest(responder.getId()),
                        coordinator.getId()
                );

        assertNotNull(result.id());
        assertEquals(incidentId, result.incidentId());
        assertEquals(responder.getId(), result.responderId());
        assertEquals(coordinator.getId(), result.assignedById());
        assertEquals(IncidentStatus.ASSIGNED, result.status());

        Incident reloaded = incidents
                .findById(incidentId)
                .orElseThrow();

        assertEquals(
                IncidentStatus.ASSIGNED,
                reloaded.getStatus()
        );

        IncidentAssignment persisted = assignments
                .findByIncident_Id(incidentId)
                .orElseThrow();

        assertEquals(
                responder.getId(),
                persisted.getResponder().getId()
        );

        ResponseStatusException repeated = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        incidentId,
                        new AssignIncidentRequest(responder.getId()),
                        coordinator.getId()
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                repeated.getStatusCode()
        );
    }
}
