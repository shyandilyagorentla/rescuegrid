package com.rescuegrid.service;

import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CitizenIncidentHistoryServiceTest {

    @Mock
    private AppUserRepository users;

    @Mock
    private IncidentRepository incidents;

    @Mock
    private IncidentStatusHistoryRepository history;

    private CitizenIncidentHistoryService service;

    @BeforeEach
    void setUp() {
        service = new CitizenIncidentHistoryService(
                users,
                incidents,
                history
        );
    }

    private AppUser createUser(Role role) {
        return new AppUser(
                "Test User",
                "test@example.com",
                "password-hash",
                role
        );
    }

    private void allowCitizen(Long id) {
        when(users.findById(id))
                .thenReturn(Optional.of(
                        createUser(Role.CITIZEN)
                ));
    }

    private void allowOwnedIncident(Long incidentId, Long citizenId) {
        when(incidents.findByIdAndReportedBy_Id(
                incidentId,
                citizenId
        )).thenReturn(Optional.of(mock(Incident.class)));
    }

    private void assertHttpStatus(
            HttpStatus expected,
            Runnable action
    ) {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                action::run
        );

        assertEquals(expected, error.getStatusCode());
    }

    @Test
    void ownerCanReadIncidentHistory() {
        allowCitizen(14L);
        allowOwnedIncident(22L, 14L);

        when(history.findByIncidentIdOrderByIdAsc(22L))
                .thenReturn(List.of(
                        new IncidentStatusHistory(
                                22L,
                                14L,
                                null,
                                IncidentStatus.REPORTED
                        )
                ));

        var result = service.getMyIncidentHistory(22L, 14L);

        assertEquals(1, result.size());
        assertEquals(22L, result.get(0).incidentId());
        assertEquals(14L, result.get(0).changedById());

        assertEquals(
                IncidentStatus.REPORTED,
                result.get(0).newStatus()
        );
    }

    @Test
    void otherCitizenCannotReadIncidentHistory() {
        allowCitizen(15L);

        when(incidents.findByIdAndReportedBy_Id(22L, 15L))
                .thenReturn(Optional.empty());

        assertHttpStatus(
                HttpStatus.NOT_FOUND,
                () -> service.getMyIncidentHistory(22L, 15L)
        );

        verifyNoInteractions(history);
    }

    @Test
    void nonexistentIncidentReturnsNotFound() {
        allowCitizen(14L);

        when(incidents.findByIdAndReportedBy_Id(999L, 14L))
                .thenReturn(Optional.empty());

        assertHttpStatus(
                HttpStatus.NOT_FOUND,
                () -> service.getMyIncidentHistory(999L, 14L)
        );

        verifyNoInteractions(history);
    }

    @Test
    void disabledCitizenCannotReadHistory() {
        AppUser disabled = createUser(Role.CITIZEN);
        disabled.setEnabled(false);

        when(users.findById(14L))
                .thenReturn(Optional.of(disabled));

        assertHttpStatus(
                HttpStatus.FORBIDDEN,
                () -> service.getMyIncidentHistory(22L, 14L)
        );

        verifyNoInteractions(incidents, history);
    }

    @Test
    void coordinatorCannotReadCitizenHistoryThroughService() {
        when(users.findById(14L))
                .thenReturn(Optional.of(
                        createUser(Role.COORDINATOR)
                ));

        assertHttpStatus(
                HttpStatus.FORBIDDEN,
                () -> service.getMyIncidentHistory(22L, 14L)
        );

        verifyNoInteractions(incidents, history);
    }

    @Test
    void incidentWithoutRecordedEventsReturnsEmptyList() {
        allowCitizen(14L);
        allowOwnedIncident(22L, 14L);

        when(history.findByIncidentIdOrderByIdAsc(22L))
                .thenReturn(List.of());

        var result = service.getMyIncidentHistory(22L, 14L);

        assertTrue(result.isEmpty());
    }
}
