package com.rescuegrid.service;

import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.dto.assignment.AssignmentPageResponse;
import com.rescuegrid.dto.assignment.IncidentAssignmentResponse;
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
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IncidentAssignmentServiceTest {

    @Mock
    private IncidentRepository incidents;

    @Mock
    private IncidentAssignmentRepository assignments;

    @Mock
    private AppUserRepository users;

    @Mock
    private IncidentStatusHistoryRepository historyRepository;

    private IncidentAssignmentService service;

    @BeforeEach
    void setUp() {
        service = new IncidentAssignmentService(
                incidents,
                assignments,
                users,
                historyRepository
        );
    }

    private AppUser user(Long id, Role role) {
        AppUser user = new AppUser(
                "Test " + role.name(),
                "test-" + id + "@example.com",
                "password-hash",
                role
        );

        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    private Incident incident() {
        Incident incident = new Incident(
                "Simulated responder assignment",
                "An emergency created for assignment testing.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                user(10L, Role.CITIZEN)
        );

        ReflectionTestUtils.setField(incident, "id", 5L);
        incident.setStatus(IncidentStatus.ASSIGNED);

        return incident;
    }

    private void allowCoordinator(Role role) {
        when(users.findById(20L))
                .thenReturn(Optional.of(user(20L, role)));
    }

    private void allowResponder() {
        when(users.findById(30L))
                .thenReturn(Optional.of(user(30L, Role.RESPONDER)));
    }

    private void allowResponderForAssignment() {
        when(users.findByIdForUpdate(30L))
                .thenReturn(Optional.of(user(30L, Role.RESPONDER)));
    }

    private void prepareSuccessfulAssignment(Role coordinatorRole) {
        allowCoordinator(coordinatorRole);
        allowResponderForAssignment();

        AppUser coordinator = user(20L, coordinatorRole);
        AppUser responder = user(30L, Role.RESPONDER);
        Incident incident = incident();

        when(incidents.transitionStatusIfCurrent(
                eq(5L),
                eq(IncidentStatus.VERIFIED),
                eq(IncidentStatus.ASSIGNED),
                any(Instant.class)
        )).thenReturn(1);

        when(incidents.findById(5L))
                .thenReturn(Optional.of(incident));

        when(users.getReferenceById(20L))
                .thenReturn(coordinator);

        when(users.getReferenceById(30L))
                .thenReturn(responder);

        when(assignments.saveAndFlush(any(IncidentAssignment.class)))
                .thenAnswer(invocation -> {
                    IncidentAssignment assignment =
                            invocation.getArgument(0);

                    ReflectionTestUtils.setField(
                            assignment, "id", 99L
                    );

                    return assignment;
                });
    }

    @Test
    void coordinatorCanAssignVerifiedIncident() {
        prepareSuccessfulAssignment(Role.COORDINATOR);

        IncidentAssignmentResponse response =
                service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                );

        assertEquals(99L, response.id());
        assertEquals(5L, response.incidentId());
        assertEquals(30L, response.responderId());
        assertEquals(20L, response.assignedById());
        assertEquals(
                IncidentStatus.ASSIGNED,
                response.status()
        );

        verify(assignments).saveAndFlush(
                any(IncidentAssignment.class)
        );
    }

    @Test
    void administratorCanAssignIncident() {
        prepareSuccessfulAssignment(Role.ADMIN);

        IncidentAssignmentResponse response =
                service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                );

        assertEquals(30L, response.responderId());
    }

    @Test
    void nonResponderCannotReceiveAssignment() {
        allowCoordinator(Role.COORDINATOR);

        when(users.findByIdForUpdate(30L))
                .thenReturn(Optional.of(
                        user(30L, Role.CITIZEN)
                ));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, assignments);
    }

    @Test
    void disabledResponderCannotReceiveAssignment() {
        allowCoordinator(Role.COORDINATOR);

        AppUser disabled = user(30L, Role.RESPONDER);
        disabled.setEnabled(false);

        when(users.findByIdForUpdate(30L))
                .thenReturn(Optional.of(disabled));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, assignments);
    }

    @Test
    void duplicateAssignmentReturnsConflict() {
        allowCoordinator(Role.COORDINATOR);
        allowResponderForAssignment();

        when(assignments.existsByIncident_Id(5L))
                .thenReturn(true);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );

        verify(incidents, never())
                .transitionStatusIfCurrent(
                        anyLong(),
                        any(IncidentStatus.class),
                        any(IncidentStatus.class),
                        any(Instant.class)
                );
    }

    @Test
    void nonVerifiedIncidentReturnsConflict() {
        allowCoordinator(Role.COORDINATOR);
        allowResponderForAssignment();

        when(incidents.existsById(5L))
                .thenReturn(true);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );

        verify(assignments, never())
                .saveAndFlush(any(IncidentAssignment.class));
    }

    @Test
    void citizenCannotAssignIncident() {
        allowCoordinator(Role.CITIZEN);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.assignIncident(
                        5L,
                        new AssignIncidentRequest(30L),
                        20L
                )
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, assignments);
    }

    @Test
    void responderCanRetrieveOwnAssignments() {
        allowResponder();

        IncidentAssignment assignment =
                new IncidentAssignment(
                        incident(),
                        user(30L, Role.RESPONDER),
                        user(20L, Role.COORDINATOR)
                );

        ReflectionTestUtils.setField(
                assignment, "id", 99L
        );

        when(assignments.findByResponder_Id(
                eq(30L),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(assignment),
                        PageRequest.of(0, 10),
                        1
                )
        );

        AssignmentPageResponse response =
                service.getMyAssignments(30L, 0, 10);

        assertEquals(1, response.content().size());
        assertEquals(1, response.totalElements());
        assertEquals(
                30L,
                response.content().get(0).responderId()
        );

        verify(assignments).findByResponder_Id(
                eq(30L),
                any(Pageable.class)
        );
    }

    @Test
    void coordinatorCanRetrieveIncidentAssignment() {
        allowCoordinator(Role.COORDINATOR);

        IncidentAssignment assignment =
                new IncidentAssignment(
                        incident(),
                        user(30L, Role.RESPONDER),
                        user(20L, Role.COORDINATOR)
                );

        ReflectionTestUtils.setField(
                assignment, "id", 99L
        );

        when(assignments.findByIncident_Id(5L))
                .thenReturn(Optional.of(assignment));

        IncidentAssignmentResponse response =
                service.getIncidentAssignment(5L, 20L);

        assertEquals(99L, response.id());
        assertEquals(5L, response.incidentId());
        assertEquals(30L, response.responderId());
    }
}
