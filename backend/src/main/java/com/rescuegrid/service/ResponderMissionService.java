package com.rescuegrid.service;

import com.rescuegrid.dto.mission.MissionProgressResponse;
import com.rescuegrid.dto.mission.UpdateMissionStatusRequest;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentAssignment;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.IncidentStatus;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;
import com.rescuegrid.repository.IncidentAssignmentRepository;
import com.rescuegrid.repository.IncidentRepository;
import com.rescuegrid.repository.IncidentStatusHistoryRepository;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResponderMissionService {

    private final IncidentAssignmentRepository assignmentRepository;
    private final IncidentRepository incidentRepository;
    private final AppUserRepository userRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public ResponderMissionService(
            IncidentAssignmentRepository assignmentRepository,
            IncidentRepository incidentRepository,
            AppUserRepository userRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.assignmentRepository = assignmentRepository;
        this.incidentRepository = incidentRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public MissionProgressResponse updateMissionStatus(
            Long assignmentId,
            UpdateMissionStatusRequest request,
            Long authenticatedResponderId
    ) {
        requireResponder(authenticatedResponderId);

        if (request == null || request.status() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mission status is required"
            );
        }

        IncidentStatus expectedStatus;

        if (request.status() == IncidentStatus.IN_PROGRESS) {
            expectedStatus = IncidentStatus.ASSIGNED;
        } else if (request.status() == IncidentStatus.RESOLVED) {
            expectedStatus = IncidentStatus.IN_PROGRESS;
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Responders can only set IN_PROGRESS or RESOLVED"
            );
        }

        IncidentAssignment assignment = assignmentRepository
                .findById(assignmentId)
                .filter(item ->
                        authenticatedResponderId.equals(
                                item.getResponder().getId()
                        )
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Assigned mission not found"
                        )
                );

        Long incidentId = assignment.getIncident().getId();

        int updatedRows = incidentRepository
                .transitionStatusIfCurrent(
                        incidentId,
                        expectedStatus,
                        request.status(),
                        Instant.now()
                );

        if (updatedRows != 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid or already completed mission transition"
            );
        }

        Incident updatedIncident = incidentRepository
                .findById(incidentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Incident not found"
                        )
                );

        historyRepository.saveAndFlush(
                new IncidentStatusHistory(
                        incidentId,
                        authenticatedResponderId,
                        expectedStatus,
                        request.status()
                )
        );

        return new MissionProgressResponse(
                assignmentId,
                incidentId,
                updatedIncident.getStatus(),
                updatedIncident.getUpdatedAt()
        );
    }

    private void requireResponder(Long responderId) {
        AppUser user = userRepository.findById(responderId)
                .filter(AppUser::isEnabled)
                .filter(item -> item.getRole() == Role.RESPONDER)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "An enabled responder account is required"
                        )
                );
    }
}
