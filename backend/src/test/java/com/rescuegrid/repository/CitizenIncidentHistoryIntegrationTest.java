package com.rescuegrid.repository;

import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.service.CitizenIncidentHistoryService;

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
class CitizenIncidentHistoryIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private IncidentRepository incidents;

    @Autowired
    private IncidentStatusHistoryRepository history;

    @Autowired
    private CitizenIncidentHistoryService service;

    private AppUser createCitizen() {
        return users.saveAndFlush(
                new AppUser(
                        "Timeline Test Citizen",
                        "citizen-history-" + UUID.randomUUID()
                                + "@example.com",
                        "test-password-hash",
                        Role.CITIZEN
                )
        );
    }

    @Test
    void shouldEnforceHistoryOwnershipInPostgreSQL() {

        AppUser owner = createCitizen();
        AppUser otherCitizen = createCitizen();

        Incident incident = incidents.saveAndFlush(
                new Incident(
                        "Synthetic incident timeline",
                        "Testing citizen-specific incident history.",
                        "Synthetic Test Area",
                        null,
                        null,
                        IncidentSeverity.HIGH,
                        owner
                )
        );

        Long incidentId = incident.getId();

        history.saveAndFlush(
                new IncidentStatusHistory(
                        incidentId,
                        owner.getId(),
                        null,
                        IncidentStatus.REPORTED
                )
        );

        var ownerHistory = service.getMyIncidentHistory(
                incidentId,
                owner.getId()
        );

        assertEquals(1, ownerHistory.size());

        assertEquals(
                IncidentStatus.REPORTED,
                ownerHistory.get(0).newStatus()
        );

        assertNotNull(ownerHistory.get(0).changedAt());

        ResponseStatusException denied = assertThrows(
                ResponseStatusException.class,
                () -> service.getMyIncidentHistory(
                        incidentId,
                        otherCitizen.getId()
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                denied.getStatusCode()
        );

        ResponseStatusException missing = assertThrows(
                ResponseStatusException.class,
                () -> service.getMyIncidentHistory(
                        999999999L,
                        owner.getId()
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                missing.getStatusCode()
        );
    }
}
