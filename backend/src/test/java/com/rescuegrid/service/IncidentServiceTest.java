package com.rescuegrid.service;

import com.rescuegrid.dto.incident.CreateIncidentRequest;
import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.math.BigDecimal;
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
class IncidentServiceTest {

    @Mock
    private IncidentRepository incidentRepository;

    @Mock
    private AppUserRepository userRepository;

    @Mock
    private IncidentStatusHistoryRepository historyRepository;

    private IncidentService service;

    @BeforeEach
    void setUp() {
        service = new IncidentService(
                incidentRepository,
                userRepository,
                historyRepository
        );
    }

    private AppUser citizen() {
        return new AppUser(
                "Test Citizen",
                "citizen@example.com",
                "password-hash",
                Role.CITIZEN
        );
    }

    private CreateIncidentRequest validRequest() {
        return new CreateIncidentRequest(
                "  Severe flooding reported  ",
                "  Water has entered multiple houses.  ",
                "  Hyderabad residential area  ",
                new BigDecimal("17.385000"),
                new BigDecimal("78.486700"),
                IncidentSeverity.HIGH
        );
    }

    @Test
    void shouldCreateIncidentForAuthenticatedCitizen() {

        AppUser user = citizen();

        when(userRepository.findById(7L))
                .thenReturn(Optional.of(user));

        when(incidentRepository.saveAndFlush(any(Incident.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0)
                );

        IncidentResponse response = service.create(
                validRequest(),
                7L
        );

        assertEquals(
                "Severe flooding reported",
                response.title()
        );

        assertEquals(
                IncidentSeverity.HIGH,
                response.severity()
        );

        assertEquals(
                IncidentStatus.REPORTED,
                response.status()
        );

        ArgumentCaptor<Incident> captor =
                ArgumentCaptor.forClass(Incident.class);

        verify(incidentRepository)
                .saveAndFlush(captor.capture());

        assertSame(
                user,
                captor.getValue().getReportedBy()
        );
    }

    @Test
    void shouldRetrieveOnlyAuthenticatedCitizensIncidents() {

        AppUser user = citizen();

        Incident incident = new Incident(
                "Flooding in test area",
                "Flood water is rising around homes.",
                "Test Area",
                null,
                null,
                IncidentSeverity.MEDIUM,
                user
        );

        when(userRepository.findById(7L))
                .thenReturn(Optional.of(user));

        when(incidentRepository
                .findByReportedBy_IdOrderByCreatedAtDesc(7L))
                .thenReturn(List.of(incident));

        List<IncidentResponse> results =
                service.findMyIncidents(7L);

        assertEquals(1, results.size());
        assertEquals(
                "Flooding in test area",
                results.get(0).title()
        );

        verify(incidentRepository)
                .findByReportedBy_IdOrderByCreatedAtDesc(7L);

        verify(incidentRepository, never()).findAll();
    }

    @Test
    void shouldRejectIncompleteCoordinates() {

        CreateIncidentRequest request =
                new CreateIncidentRequest(
                        "Flooding in test area",
                        "Water is entering multiple homes.",
                        "Test Area",
                        new BigDecimal("17.385000"),
                        null,
                        IncidentSeverity.HIGH
                );

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.create(request, 7L)
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        verifyNoInteractions(incidentRepository);
    }

    @Test
    void shouldRejectWhitespaceOnlyTitle() {

        CreateIncidentRequest request =
                new CreateIncidentRequest(
                        "     ",
                        "Water is entering multiple homes.",
                        "Test Area",
                        null,
                        null,
                        IncidentSeverity.MEDIUM
                );

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.create(request, 7L)
                );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode()
        );

        verifyNoInteractions(incidentRepository);
    }

    @Test
    void shouldRejectNonCitizenReporter() {

        AppUser responder = new AppUser(
                "Test Responder",
                "responder@example.com",
                "password-hash",
                Role.RESPONDER
        );

        when(userRepository.findById(7L))
                .thenReturn(Optional.of(responder));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.create(
                                validRequest(),
                                7L
                        )
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );

        verifyNoInteractions(incidentRepository);
    }
}
