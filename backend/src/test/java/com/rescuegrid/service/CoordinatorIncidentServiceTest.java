package com.rescuegrid.service;

import com.rescuegrid.dto.incident.*;
import com.rescuegrid.entity.*;
import com.rescuegrid.enums.*;
import com.rescuegrid.repository.*;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CoordinatorIncidentServiceTest {

    @Mock
    IncidentRepository incidents;

    @Mock
    AppUserRepository users;

    @Mock
    IncidentReviewAuditRepository audits;

    @Mock
    IncidentStatusHistoryRepository history;

    CoordinatorIncidentService service;

    @BeforeEach
    void setUp() {
        service = new CoordinatorIncidentService(
                incidents, users, audits, history
        );
    }

    private AppUser user(Role role) {
        return new AppUser(
                "Test User",
                "test@example.com",
                "password-hash",
                role
        );
    }

    private Incident incident() {
        return new Incident(
                "Simulated flood incident",
                "Flooding affecting several houses.",
                "Synthetic Area",
                null,
                null,
                IncidentSeverity.HIGH,
                user(Role.CITIZEN)
        );
    }

    private void allow(Role role) {
        when(users.findById(20L))
                .thenReturn(Optional.of(user(role)));
    }

    private Incident prepareSuccessfulReview(
            IncidentStatus target
    ) {
        Incident incident = incident();

        when(incidents.transitionStatusIfCurrent(
                eq(5L),
                eq(IncidentStatus.REPORTED),
                eq(target),
                any(Instant.class)
        )).thenAnswer(invocation -> {
            incident.setStatus(target);
            return 1;
        });

        when(audits.saveAndFlush(any(IncidentReviewAudit.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0)
                );

        when(incidents.findById(5L))
                .thenReturn(Optional.of(incident));

        return incident;
    }

    @Test
    void coordinatorVerifiesAndWritesAudit() {
        allow(Role.COORDINATOR);
        prepareSuccessfulReview(IncidentStatus.VERIFIED);

        IncidentResponse response = service.reviewIncident(
                5L,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.VERIFY
                ),
                20L
        );

        assertEquals(
                IncidentStatus.VERIFIED,
                response.status()
        );

        ArgumentCaptor<IncidentReviewAudit> captor =
                ArgumentCaptor.forClass(IncidentReviewAudit.class);

        verify(audits).saveAndFlush(captor.capture());

        assertEquals(5L, captor.getValue().getIncidentId());
        assertEquals(20L, captor.getValue().getReviewerId());
        assertEquals(
                IncidentReviewDecision.VERIFY,
                captor.getValue().getDecision()
        );
    }

    @Test
    void coordinatorRejectsAndWritesAudit() {
        allow(Role.COORDINATOR);
        prepareSuccessfulReview(IncidentStatus.REJECTED);

        IncidentResponse response = service.reviewIncident(
                5L,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.REJECT
                ),
                20L
        );

        assertEquals(
                IncidentStatus.REJECTED,
                response.status()
        );

        ArgumentCaptor<IncidentReviewAudit> captor =
                ArgumentCaptor.forClass(IncidentReviewAudit.class);

        verify(audits).saveAndFlush(captor.capture());

        assertEquals(
                IncidentReviewDecision.REJECT,
                captor.getValue().getDecision()
        );
    }

    @Test
    void administratorCanReview() {
        allow(Role.ADMIN);
        prepareSuccessfulReview(IncidentStatus.VERIFIED);

        IncidentResponse response = service.reviewIncident(
                5L,
                new ReviewIncidentRequest(
                        IncidentReviewDecision.VERIFY
                ),
                20L
        );

        assertEquals(
                IncidentStatus.VERIFIED,
                response.status()
        );
    }

    @Test
    void secondReviewReturnsConflictAndWritesNoAudit() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(5L)).thenReturn(true);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.reviewIncident(
                        5L,
                        new ReviewIncidentRequest(
                                IncidentReviewDecision.REJECT
                        ),
                        20L
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                error.getStatusCode()
        );

        verifyNoInteractions(audits);
    }

    @Test
    void unknownIncidentReturnsNotFound() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(999L))
                .thenReturn(false);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.reviewIncident(
                        999L,
                        new ReviewIncidentRequest(
                                IncidentReviewDecision.VERIFY
                        ),
                        20L
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                error.getStatusCode()
        );
    }

    @Test
    void citizenCannotReview() {
        allow(Role.CITIZEN);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.reviewIncident(
                        5L,
                        new ReviewIncidentRequest(
                                IncidentReviewDecision.VERIFY
                        ),
                        20L
                )
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, audits);
    }

    @Test
    void coordinatorCanFilterIncidents() {
        allow(Role.COORDINATOR);

        when(incidents.findByStatus(
                eq(IncidentStatus.REPORTED),
                any(Pageable.class)
        )).thenReturn(
                new PageImpl<>(
                        List.of(incident()),
                        PageRequest.of(0, 10),
                        1
                )
        );

        IncidentPageResponse result = service.listIncidents(
                20L,
                IncidentStatus.REPORTED,
                0,
                10
        );

        assertEquals(1, result.content().size());
        assertEquals(1, result.totalElements());
    }

    @Test
    void invalidPageSizeReturnsBadRequest() {
        allow(Role.COORDINATOR);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.listIncidents(
                        20L, null, 0, 101
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents);
    }

    @Test
    void coordinatorCanReadAuditHistory() {
        allow(Role.COORDINATOR);

        when(incidents.existsById(5L))
                .thenReturn(true);

        IncidentReviewAudit audit = new IncidentReviewAudit(
                5L,
                20L,
                IncidentReviewDecision.VERIFY,
                IncidentStatus.REPORTED,
                IncidentStatus.VERIFIED
        );

        when(audits.findByIncidentIdOrderByIdAsc(5L))
                .thenReturn(List.of(audit));

        List<IncidentReviewAuditResponse> history =
                service.reviewHistory(5L, 20L);

        assertEquals(1, history.size());
        assertEquals(20L, history.get(0).reviewerId());
        assertEquals(
                IncidentStatus.VERIFIED,
                history.get(0).newStatus()
        );
    }

    @Test
    void citizenCannotReadAuditHistory() {
        allow(Role.CITIZEN);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.reviewHistory(5L, 20L)
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatusCode()
        );

        verifyNoInteractions(incidents, audits);
    }
}
