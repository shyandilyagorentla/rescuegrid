package com.rescuegrid.repository;

import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.dto.incident.CreateIncidentRequest;
import com.rescuegrid.dto.incident.ReviewIncidentRequest;
import com.rescuegrid.dto.mission.UpdateMissionStatusRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentReviewDecision;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.CoordinatorIncidentService;
import com.rescuegrid.service.IncidentAssignmentService;
import com.rescuegrid.service.IncidentClosureService;
import com.rescuegrid.service.IncidentService;
import com.rescuegrid.service.ResponderMissionService;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class IncidentTimelineIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentStatusHistoryRepository historyRepository;

    @Autowired
    private IncidentService incidentService;

    @Autowired
    private CoordinatorIncidentService coordinatorService;

    @Autowired
    private IncidentAssignmentService assignmentService;

    @Autowired
    private ResponderMissionService missionService;

    @Autowired
    private IncidentClosureService closureService;

    private AppUser createUser(Role role) {
        return users.saveAndFlush(
                new AppUser(
                        "Timeline Test " + role,
                        "timeline-" + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        role
                )
        );
    }

    private Long reportIncident(Long citizenId) {
        return incidentService.create(
                new CreateIncidentRequest(
                        "TEST ONLY - Incident timeline",
                        "Synthetic emergency report for testing "
                                + "the complete incident history.",
                        "Synthetic Test Area - No Dispatch",
                        null,
                        null,
                        IncidentSeverity.HIGH
                ),
                citizenId
        ).id();
    }

    @Test
    void completeLifecycleShouldRecordAllSixEvents() {

        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);
        AppUser responder = createUser(Role.RESPONDER);

        Long incidentId = reportIncident(citizen.getId());

        coordinatorService.reviewIncident(
                incidentId,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.VERIFY
                ),
                coordinator.getId()
        );

        Long assignmentId = assignmentService.assignIncident(
                incidentId,
                new AssignIncidentRequest(responder.getId()),
                coordinator.getId()
        ).id();

        missionService.updateMissionStatus(
                assignmentId,
                new UpdateMissionStatusRequest(
                        IncidentStatus.IN_PROGRESS
                ),
                responder.getId()
        );

        missionService.updateMissionStatus(
                assignmentId,
                new UpdateMissionStatusRequest(
                        IncidentStatus.RESOLVED
                ),
                responder.getId()
        );

        closureService.closeIncident(
                incidentId,
                coordinator.getId()
        );

        List<IncidentStatusHistory> events =
                historyRepository.findByIncidentIdOrderByIdAsc(
                        incidentId
                );

        assertEquals(6, events.size());

        IncidentStatus[] previous = {
                null,
                IncidentStatus.REPORTED,
                IncidentStatus.VERIFIED,
                IncidentStatus.ASSIGNED,
                IncidentStatus.IN_PROGRESS,
                IncidentStatus.RESOLVED
        };

        IncidentStatus[] next = {
                IncidentStatus.REPORTED,
                IncidentStatus.VERIFIED,
                IncidentStatus.ASSIGNED,
                IncidentStatus.IN_PROGRESS,
                IncidentStatus.RESOLVED,
                IncidentStatus.CLOSED
        };

        Long[] expectedActors = {
                citizen.getId(),
                coordinator.getId(),
                coordinator.getId(),
                responder.getId(),
                responder.getId(),
                coordinator.getId()
        };

        for (int i = 0; i < events.size(); i++) {
            IncidentStatusHistory event = events.get(i);

            assertEquals(incidentId, event.getIncidentId());
            assertEquals(previous[i], event.getPreviousStatus());
            assertEquals(next[i], event.getNewStatus());
            assertEquals(expectedActors[i], event.getChangedById());
            assertNotNull(event.getChangedAt());
        }

        assertEquals(
                IncidentStatus.CLOSED,
                incidents.findById(incidentId)
                        .orElseThrow()
                        .getStatus()
        );
    }

    @Test
    void rejectedIncidentShouldRecordTwoEvents() {

        AppUser citizen = createUser(Role.CITIZEN);
        AppUser coordinator = createUser(Role.COORDINATOR);

        Long incidentId = reportIncident(citizen.getId());

        coordinatorService.reviewIncident(
                incidentId,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.REJECT
                ),
                coordinator.getId()
        );

        List<IncidentStatusHistory> events =
                historyRepository.findByIncidentIdOrderByIdAsc(
                        incidentId
                );

        assertEquals(2, events.size());

        assertNull(events.get(0).getPreviousStatus());

        assertEquals(
                IncidentStatus.REPORTED,
                events.get(0).getNewStatus()
        );

        assertEquals(
                IncidentStatus.REPORTED,
                events.get(1).getPreviousStatus()
        );

        assertEquals(
                IncidentStatus.REJECTED,
                events.get(1).getNewStatus()
        );

        assertEquals(
                coordinator.getId(),
                events.get(1).getChangedById()
        );
    }
}
