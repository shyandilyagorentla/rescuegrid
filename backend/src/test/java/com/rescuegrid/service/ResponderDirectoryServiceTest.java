package com.rescuegrid.service;

import com.rescuegrid.dto.assignment.ResponderSummaryResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ResponderDirectoryServiceTest {

    @Mock
    private AppUserRepository repository;

    private ResponderDirectoryService service;

    @BeforeEach
    void setUp() {
        service = new ResponderDirectoryService(repository);
    }

    private AppUser requester(Role role, boolean enabled) {
        AppUser user = new AppUser(
                "Test User",
                "test@example.com",
                "password-hash",
                role
        );

        user.setEnabled(enabled);

        return user;
    }

    @Test
    void coordinatorCanListResponders() {
        when(repository.findById(1L))
                .thenReturn(Optional.of(
                        requester(Role.COORDINATOR, true)
                ));

        AppUser responder = mock(AppUser.class);

        when(responder.getId()).thenReturn(10L);
        when(responder.getFullName())
                .thenReturn("Rescue Responder");

        when(repository
                .findAllByRoleAndEnabledTrueOrderByFullNameAscIdAsc(
                        Role.RESPONDER
                ))
                .thenReturn(List.of(responder));

        List<ResponderSummaryResponse> result =
                service.listResponders(1L);

        assertEquals(
                List.of(new ResponderSummaryResponse(
                        10L,
                        "Rescue Responder"
                )),
                result
        );
    }

    @Test
    void administratorCanListResponders() {
        when(repository.findById(1L))
                .thenReturn(Optional.of(
                        requester(Role.ADMIN, true)
                ));

        when(repository
                .findAllByRoleAndEnabledTrueOrderByFullNameAscIdAsc(
                        Role.RESPONDER
                ))
                .thenReturn(List.of());

        assertTrue(service.listResponders(1L).isEmpty());
    }

    @Test
    void citizenCannotListResponders() {
        when(repository.findById(1L))
                .thenReturn(Optional.of(
                        requester(Role.CITIZEN, true)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.listResponders(1L)
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );

        verify(repository, never())
                .findAllByRoleAndEnabledTrueOrderByFullNameAscIdAsc(
                        Role.RESPONDER
                );
    }

    @Test
    void responderCannotListResponders() {
        when(repository.findById(1L))
                .thenReturn(Optional.of(
                        requester(Role.RESPONDER, true)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.listResponders(1L)
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }

    @Test
    void disabledCoordinatorCannotListResponders() {
        when(repository.findById(1L))
                .thenReturn(Optional.of(
                        requester(Role.COORDINATOR, false)
                ));

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.listResponders(1L)
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }

    @Test
    void unknownUserCannotListResponders() {
        when(repository.findById(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.listResponders(999L)
                );

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode()
        );
    }
}
