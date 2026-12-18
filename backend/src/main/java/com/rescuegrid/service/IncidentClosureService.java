package com.rescuegrid.service;

import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.dto.incident.IncidentStatusHistoryResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentClosureService {

    private final IncidentRepository incidentRepository;
    private final AppUserRepository userRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public IncidentClosureService(
            IncidentRepository incidentRepository,
            AppUserRepository userRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.incidentRepository = incidentRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public IncidentResponse closeIncident(
            Long incidentId,
            Long coordinatorId
    ) {
        requireCoordinatorOrAdmin(coordinatorId);

        int updated = incidentRepository.transitionStatusIfCurrent(
                incidentId,
                IncidentStatus.RESOLVED,
                IncidentStatus.CLOSED,
                Instant.now()
        );

        if (updated != 1) {
            if (!incidentRepository.existsById(incidentId)) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Incident not found"
                );
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only RESOLVED incidents can be closed"
            );
        }

        historyRepository.saveAndFlush(
                new IncidentStatusHistory(
                        incidentId,
                        coordinatorId,
                        IncidentStatus.RESOLVED,
                        IncidentStatus.CLOSED
                )
        );

        Incident incident = incidentRepository
                .findById(incidentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Incident not found"
                        )
                );

        return toResponse(incident);
    }

    @Transactional(readOnly = true)
    public List<IncidentStatusHistoryResponse> getHistory(
            Long incidentId,
            Long coordinatorId
    ) {
        requireCoordinatorOrAdmin(coordinatorId);

        if (!incidentRepository.existsById(incidentId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Incident not found"
            );
        }

        return historyRepository
                .findByIncidentIdOrderByIdAsc(incidentId)
                .stream()
                .map(item -> new IncidentStatusHistoryResponse(
                        item.getId(),
                        item.getIncidentId(),
                        item.getChangedById(),
                        item.getPreviousStatus(),
                        item.getNewStatus(),
                        item.getChangedAt()
                ))
                .toList();
    }

    private void requireCoordinatorOrAdmin(Long userId) {
        AppUser user = userRepository.findById(userId)
                .filter(AppUser::isEnabled)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Coordinator or administrator required"
                        )
                );

        if (user.getRole() != Role.COORDINATOR
                && user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Coordinator or administrator required"
            );
        }
    }

    private IncidentResponse toResponse(Incident incident) {
        return new IncidentResponse(
                incident.getId(),
                incident.getTitle(),
                incident.getDescription(),
                incident.getLocationText(),
                incident.getLatitude(),
                incident.getLongitude(),
                incident.getSeverity(),
                incident.getStatus(),
                incident.getReportedBy().getId(),
                incident.getCreatedAt(),
                incident.getUpdatedAt()
        );
    }
}
