package com.rescuegrid.service;

import com.rescuegrid.dto.mission.MissionProgressResponse;
import com.rescuegrid.dto.mission.UpdateMissionStatusRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentAssignment;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentAssignmentRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ResponderMissionServiceTest {

    @Mock
    private IncidentAssignmentRepository assignments;

    @Mock
    private IncidentRepository incidents;

    @Mock
    private AppUserRepository users;

    @Mock
    private IncidentStatusHistoryRepository historyRepository;

    private ResponderMissionService service;

    @BeforeEach
    void setUp() {
        service = new ResponderMissionService(
                assignments,
                incidents,
                users,
                historyRepository
        );
    }

    private AppUser user(Long id, Role role) {
        AppUser result = new AppUser(
                "Test " + role,
                "mission-" + id + "@example.com",
                "test-password-hash",
                role
        );

        ReflectionTestUtils.setField(result, "id", id);
        return result;
    }

    private Incident incident(IncidentStatus status) {
        Incident result = new Incident(
                "Synthetic responder mission",
                "Emergency report created for mission tests.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                user(10L, Role.CITIZEN)
        );

        ReflectionTestUtils.setField(result, "id", 5L);
        result.setStatus(status);

        return result;
    }

    private IncidentAssignment assignment(Long responderId) {
        IncidentAssignment result = new IncidentAssignment(
                incident(IncidentStatus.ASSIGNED),
                user(responderId, Role.RESPONDER),
                user(20L, Role.COORDINATOR)
        );

        ReflectionTestUtils.setField(result, "id", 99L);
        return result;
    }

    private void allowResponder() {
        when(users.findById(30L))
                .thenReturn(Optional.of(
                        user(30L, Role.RESPONDER)
                ));
    }

    private void allowOwnedAssignment() {
        allowResponder();

        when(assignments.findById(99L))
                .thenReturn(Optional.of(assignment(30L)));
    }

    private void successfulTransition(
            IncidentStatus expected,
            IncidentStatus target
    ) {
        allowOwnedAssignment();

        when(incidents.transitionStatusIfCurrent(
                eq(5L),
                eq(expected),
                eq(target),
                any(Instant.class)
        )).thenReturn(1);

        when(incidents.findById(5L))
                .thenReturn(Optional.of(incident(target)));
    }

    private void assertStatus(
            HttpStatus expectedStatus,
            Runnable operation
    ) {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                operation::run
        );

        assertEquals(
                expectedStatus,
                error.getStatusCode()
        );
    }

    @Test
    void responderCanStartAssignedMission() {
        successfulTransition(
                IncidentStatus.ASSIGNED,
                IncidentStatus.IN_PROGRESS
        );

        MissionProgressResponse response =
                service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                );

        assertEquals(99L, response.assignmentId());
        assertEquals(5L, response.incidentId());
        assertEquals(
                IncidentStatus.IN_PROGRESS,
                response.status()
        );
    }

    @Test
    void responderCanResolveStartedMission() {
        successfulTransition(
                IncidentStatus.IN_PROGRESS,
                IncidentStatus.RESOLVED
        );

        MissionProgressResponse response =
                service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.RESOLVED
                        ),
                        30L
                );

        assertEquals(
                IncidentStatus.RESOLVED,
                response.status()
        );
    }

    @Test
    void cannotResolveWithoutStarting() {
        allowOwnedAssignment();

        assertStatus(
                HttpStatus.CONFLICT,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.RESOLVED
                        ),
                        30L
                )
        );

        verify(incidents).transitionStatusIfCurrent(
                eq(5L),
                eq(IncidentStatus.IN_PROGRESS),
                eq(IncidentStatus.RESOLVED),
                any(Instant.class)
        );
    }

    @Test
    void cannotStartMissionTwice() {
        allowOwnedAssignment();

        assertStatus(
                HttpStatus.CONFLICT,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                )
        );
    }

    @Test
    void otherResponderCannotUpdateMission() {
        allowResponder();

        when(assignments.findById(99L))
                .thenReturn(Optional.of(assignment(31L)));

        assertStatus(
                HttpStatus.NOT_FOUND,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                )
        );

        verifyNoInteractions(incidents);
    }

    @Test
    void disabledResponderCannotUpdateMission() {
        AppUser disabled = user(30L, Role.RESPONDER);
        disabled.setEnabled(false);

        when(users.findById(30L))
                .thenReturn(Optional.of(disabled));

        assertStatus(
                HttpStatus.FORBIDDEN,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                )
        );

        verifyNoInteractions(assignments, incidents);
    }

    @Test
    void nonResponderCannotUpdateMission() {
        when(users.findById(30L))
                .thenReturn(Optional.of(
                        user(30L, Role.COORDINATOR)
                ));

        assertStatus(
                HttpStatus.FORBIDDEN,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                )
        );

        verifyNoInteractions(assignments, incidents);
    }

    @Test
    void invalidTargetStatusIsRejected() {
        allowResponder();

        assertStatus(
                HttpStatus.BAD_REQUEST,
                () -> service.updateMissionStatus(
                        99L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.REPORTED
                        ),
                        30L
                )
        );

        verifyNoInteractions(assignments, incidents);
    }

    @Test
    void missingAssignmentReturnsNotFound() {
        allowResponder();

        when(assignments.findById(999L))
                .thenReturn(Optional.empty());

        assertStatus(
                HttpStatus.NOT_FOUND,
                () -> service.updateMissionStatus(
                        999L,
                        new UpdateMissionStatusRequest(
                                IncidentStatus.IN_PROGRESS
                        ),
                        30L
                )
        );

        verifyNoInteractions(incidents);
    }
}
