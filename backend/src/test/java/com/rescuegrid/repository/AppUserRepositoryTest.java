package com.rescuegrid.repository;

import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AppUserRepositoryTest {

    @Autowired
    private AppUserRepository repository;

    @Test
    void shouldSaveAndFindCitizenByEmailIgnoringCase() {

        AppUser user = new AppUser(
                "RescueGrid Test Citizen",
                "citizen.repository.test@example.com",
                "test-hash-not-a-real-password",
                Role.CITIZEN
        );

        AppUser saved = repository.saveAndFlush(user);

        assertNotNull(saved.getId());
        assertNotNull(saved.getCreatedAt());
        assertEquals(Role.CITIZEN, saved.getRole());

        AppUser found = repository
                .findByEmailIgnoreCase(
                        "CITIZEN.REPOSITORY.TEST@EXAMPLE.COM"
                )
                .orElseThrow();

        assertEquals(saved.getId(), found.getId());
        assertEquals(saved.getEmail(), found.getEmail());

        assertTrue(
                repository.existsByEmailIgnoreCase(
                        "Citizen.Repository.Test@example.com"
                )
        );
    }
}
