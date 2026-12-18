package com.rescuegrid.repository;

import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentAssignment;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;

import jakarta.persistence.EntityManager;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class IncidentAssignmentRepositoryTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentAssignmentRepository assignments;

    @Autowired
    private EntityManager entityManager;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Assignment Test " + role.name(),
                        "assignment-" + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    @Test
    void shouldSaveAndRetrieveResponderAssignment() {

        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);
        AppUser responder = createUser(Role.RESPONDER);

        Incident incident = new Incident(
                "Synthetic rescue assignment incident",
                "A simulated incident for testing responder assignments.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                citizen
        );

        incident.setStatus(IncidentStatus.VERIFIED);

        incident = incidents.saveAndFlush(incident);

        IncidentAssignment assignment =
                new IncidentAssignment(
                        incident,
                        responder,
                        coordinator
                );

        assignment = assignments.saveAndFlush(assignment);

        Long assignmentId = assignment.getId();
        Long incidentId = incident.getId();
        Long responderId = responder.getId();
        Long coordinatorId = coordinator.getId();

        assertNotNull(assignmentId);
        assertNotNull(assignment.getAssignedAt());

        entityManager.flush();
        entityManager.clear();

        IncidentAssignment loaded = assignments
                .findByIncident_Id(incidentId)
                .orElseThrow();

        assertEquals(assignmentId, loaded.getId());
        assertEquals(incidentId, loaded.getIncident().getId());
        assertEquals(responderId, loaded.getResponder().getId());
        assertEquals(coordinatorId, loaded.getAssignedBy().getId());

        assertTrue(assignments.existsByIncident_Id(incidentId));

        Page<IncidentAssignment> responderAssignments =
                assignments.findByResponder_Id(
                        responderId,
                        PageRequest.of(0, 10)
                );

        assertEquals(1, responderAssignments.getTotalElements());

        assertEquals(
                assignmentId,
                responderAssignments.getContent().get(0).getId()
        );
    }
}
