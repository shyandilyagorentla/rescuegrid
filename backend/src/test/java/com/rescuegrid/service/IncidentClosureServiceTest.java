package com.rescuegrid.service;

import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IncidentClosureServiceTest {

    @Mock
    IncidentRepository incidents;

    @Mock
    AppUserRepository users;

    @Mock
    IncidentStatusHistoryRepository history;

    IncidentClosureService service;

    @BeforeEach
    void setUp() {
        service = new IncidentClosureService(
                incidents, users, history
        );
    }

    private AppUser user(Role role) {
        return new AppUser(
                "Test User",
                "user@example.com",
                "test-hash",
                role
        );
    }

    private void allow(Role role) {
        when(users.findById(20L))
                .thenReturn(Optional.of(user(role)));
    }

    private Incident incident(IncidentStatus status) {
        Incident incident = new Incident(
                "Synthetic rescue closure",
                "Testing the incident closure workflow.",
                "Synthetic Test Area",
                null,
                null,
                IncidentSeverity.HIGH,
                user(Role.CITIZEN)
        );

        incident.setStatus(status);
        return incident;
    }

    @Test
    void coordinatorCanCloseAndRecordHistory() {
        allow(Role.COORDINATOR);

        when(incidents.transitionStatusIfCurrent(
                eq(5L),
                eq(IncidentStatus.RESOLVED),
                eq(IncidentStatus.CLOSED),
                any(Instant.class)
        )).thenReturn(1);

        when(incidents.findById(5L))
                .thenReturn(Optional.of(
                        incident(IncidentStatus.CLOSED)
                ));

        IncidentResponse response =
                service.closeIncident(5L, 20L);

        assertEquals(
                IncidentStatus.CLOSED,
                response.status()
        );

        ArgumentCaptor<IncidentStatusHistory> captor =
                ArgumentCaptor.forClass(
                        IncidentStatusHistory.class
                );

        verify(history).saveAndFlush(captor.capture());

        assertEquals(
                5L,
                captor.getValue().getIncidentId()
        );

        assertEquals(
                20L,
                captor.getValue().getChangedById()
        );

        assertEquals(
                IncidentStatus.RESOLVED,
                captor.getValue().getPreviousStatus()
        );

        assertEquals(
                IncidentStatus.CLOSED,
                captor.getValue().getNewStatus()
        );
    }

    @Test
    void adminCanCloseIncident() {
        allow(Role.ADMIN);

        when(incidents.transitionStatusIfCurrent(
                eq(5L),
                eq(IncidentStatus.RESOLVED),
                eq(IncidentStatus.CLOSED),
                any(Instant.class)
        )).thenReturn(1);

        when(incidents.findById(5L))
                .thenReturn(Optional.of(
                        incident(IncidentStatus.CLOSED)
                ));

        assertEquals(
                IncidentStatus.CLOSED,
                service.closeIncident(5L, 20L).status()
        );
    }

    @Test
    void repeatedClosureReturnsConflict() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(5L))
                .thenReturn(true);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.closeIncident(5L, 20L)
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );

        verifyNoInteractions(history);
    }

    @Test
    void missingIncidentReturnsNotFound() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(999L))
                .thenReturn(false);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.closeIncident(999L, 20L)
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                error.getStatusCode()
        );
    }

    @Test
    void citizenCannotCloseIncident() {
        allow(Role.CITIZEN);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.closeIncident(5L, 20L)
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, history);
    }

    @Test
    void coordinatorCanReadHistory() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(5L))
                .thenReturn(true);

        when(history.findByIncidentIdOrderByIdAsc(5L))
                .thenReturn(List.of(
                        new IncidentStatusHistory(
                                5L,
                                20L,
                                IncidentStatus.RESOLVED,
                                IncidentStatus.CLOSED
                        )
                ));

        var results = service.getHistory(5L, 20L);

        assertEquals(1, results.size());
        assertEquals(
                IncidentStatus.CLOSED,
                results.get(0).newStatus()
        );
    }
}
