package com.rescuegrid.service;

import com.rescuegrid.dto.incident.CreateIncidentRequest;
import com.rescuegrid.dto.incident.IncidentResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentStatus;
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
public class IncidentService {

    private final IncidentRepository incidentRepository;
    private final AppUserRepository userRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public IncidentService(
            IncidentRepository incidentRepository,
            AppUserRepository userRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.incidentRepository = incidentRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public IncidentResponse create(
            CreateIncidentRequest request,
            Long authenticatedUserId
    ) {
        String title = request.title().trim();
        String description = request.description().trim();
        String locationText = request.locationText().trim();

        if (title.length() < 5 ||
                description.length() < 10 ||
                locationText.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title, description or location is too short"
            );
        }

        boolean hasLatitude = request.latitude() != null;
        boolean hasLongitude = request.longitude() != null;

        if (hasLatitude != hasLongitude) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude and longitude must be supplied together"
            );
        }

        AppUser citizen = requireCitizen(authenticatedUserId);

        Incident incident = new Incident(
                title,
                description,
                locationText,
                request.latitude(),
                request.longitude(),
                request.severity(),
                citizen
        );

        Incident saved = incidentRepository.saveAndFlush(incident);

        historyRepository.saveAndFlush(
                new IncidentStatusHistory(
                        saved.getId(),
                        authenticatedUserId,
                        null,
                        IncidentStatus.REPORTED
                )
        );

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<IncidentResponse> findMyIncidents(
            Long authenticatedUserId
    ) {
        requireCitizen(authenticatedUserId);

        return incidentRepository
                .findByReportedBy_IdOrderByCreatedAtDesc(
                        authenticatedUserId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private AppUser requireCitizen(Long userId) {
        return userRepository.findById(userId)
                .filter(AppUser::isEnabled)
                .filter(user -> user.getRole() == Role.CITIZEN)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "An enabled citizen account is required"
                        )
                );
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
