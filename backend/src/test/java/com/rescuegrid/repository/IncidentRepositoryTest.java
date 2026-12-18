package com.rescuegrid.repository;

import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;

import jakarta.persistence.EntityManager;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class IncidentRepositoryTest {

    @Autowired
    private IncidentRepository incidentRepository;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void shouldSaveAndRetrieveReportedIncident() {

        AppUser citizen = new AppUser(
                "Incident Test Citizen",
                "incident-" + UUID.randomUUID()
                        + "@example.com",
                "test-password-hash",
                Role.CITIZEN
        );

        citizen = userRepository.saveAndFlush(citizen);

        Incident incident = new Incident(
                "Flooding near residential area",
                "Heavy rainfall has flooded several streets.",
                "Test Location, Hyderabad",
                new BigDecimal("17.385000"),
                new BigDecimal("78.486700"),
                IncidentSeverity.HIGH,
                citizen
        );

        Incident saved =
                incidentRepository.saveAndFlush(incident);

        Long incidentId = saved.getId();
        Long citizenId = citizen.getId();

        assertNotNull(incidentId);

        entityManager.flush();
        entityManager.clear();

        Incident loaded = incidentRepository
                .findById(incidentId)
                .orElseThrow();

        assertEquals(
                "Flooding near residential area",
                loaded.getTitle()
        );

        assertEquals(
                IncidentSeverity.HIGH,
                loaded.getSeverity()
        );

        assertEquals(
                IncidentStatus.REPORTED,
                loaded.getStatus()
        );

        assertEquals(
                citizenId,
                loaded.getReportedBy().getId()
        );

        assertEquals(
                0,
                new BigDecimal("17.385000")
                        .compareTo(loaded.getLatitude())
        );

        assertNotNull(loaded.getCreatedAt());
        assertNotNull(loaded.getUpdatedAt());

        List<Incident> citizenIncidents =
                incidentRepository
                        .findByReportedBy_IdOrderByCreatedAtDesc(
                                citizenId
                        );

        assertTrue(
                citizenIncidents.stream()
                        .anyMatch(item ->
                                item.getId().equals(incidentId)
                        )
        );
    }
}
