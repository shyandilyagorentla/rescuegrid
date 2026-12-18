package com.rescuegrid.service;

import com.rescuegrid.dto.incident.IncidentStatusHistoryResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CitizenIncidentHistoryService {

    private final AppUserRepository userRepository;
    private final IncidentRepository incidentRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public CitizenIncidentHistoryService(
            AppUserRepository userRepository,
            IncidentRepository incidentRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.userRepository = userRepository;
        this.incidentRepository = incidentRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public List<IncidentStatusHistoryResponse> getMyIncidentHistory(
            Long incidentId,
            Long authenticatedCitizenId
    ) {
        if (authenticatedCitizenId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Citizen authentication required"
            );
        }

        AppUser user = userRepository
                .findById(authenticatedCitizenId)
                .filter(AppUser::isEnabled)
                .filter(item -> item.getRole() == Role.CITIZEN)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "An enabled citizen account is required"
                        )
                );

        if (incidentId == null || incidentId <= 0) {
            throw incidentNotFound();
        }

        incidentRepository.findByIdAndReportedBy_Id(
                incidentId,
                authenticatedCitizenId
        ).orElseThrow(this::incidentNotFound);

        return historyRepository
                .findByIncidentIdOrderByIdAsc(incidentId)
                .stream()
                .map(entry -> new IncidentStatusHistoryResponse(
                        entry.getId(),
                        entry.getIncidentId(),
                        entry.getChangedById(),
                        entry.getPreviousStatus(),
                        entry.getNewStatus(),
                        entry.getChangedAt()
                ))
                .toList();
    }

    private ResponseStatusException incidentNotFound() {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Incident not found"
        );
    }
}
