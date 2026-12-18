package com.rescuegrid.service;

import com.rescuegrid.dto.assignment.AssignIncidentRequest;
import com.rescuegrid.dto.assignment.AssignmentPageResponse;
import com.rescuegrid.dto.assignment.IncidentAssignmentResponse;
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

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentAssignmentService {

    private final IncidentRepository incidentRepository;
    private final IncidentAssignmentRepository assignmentRepository;
    private final AppUserRepository userRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public IncidentAssignmentService(
            IncidentRepository incidentRepository,
            IncidentAssignmentRepository assignmentRepository,
            AppUserRepository userRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.incidentRepository = incidentRepository;
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public IncidentAssignmentResponse assignIncident(
            Long incidentId,
            AssignIncidentRequest request,
            Long coordinatorId
    ) {
        requireCoordinatorOrAdmin(coordinatorId);

        if (request == null || request.responderId() == null
                || request.responderId() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid responder ID is required"
            );
        }

        Long responderId = request.responderId();

        requireResponderForAssignment(responderId);

        if (assignmentRepository.existsByIncident_Id(incidentId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Incident already has a responder assignment"
            );
        }

        int changed = incidentRepository.transitionStatusIfCurrent(
                incidentId,
                IncidentStatus.VERIFIED,
                IncidentStatus.ASSIGNED,
                Instant.now()
        );

        if (changed != 1) {
            if (!incidentRepository.existsById(incidentId)) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Incident not found"
                );
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only VERIFIED incidents can be assigned"
            );
        }

        // The atomic update clears the persistence context.
        // Reload the incident and obtain fresh user references.
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Incident not found"
                        )
                );

        AppUser responder =
                userRepository.getReferenceById(responderId);

        AppUser coordinator =
                userRepository.getReferenceById(coordinatorId);

        IncidentAssignment assignment = new IncidentAssignment(
                incident,
                responder,
                coordinator
        );

        IncidentAssignment saved =
                assignmentRepository.saveAndFlush(assignment);

        historyRepository.saveAndFlush(
                new IncidentStatusHistory(
                        incidentId,
                        coordinatorId,
                        IncidentStatus.VERIFIED,
                        IncidentStatus.ASSIGNED
                )
        );

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public IncidentAssignmentResponse getIncidentAssignment(
            Long incidentId,
            Long coordinatorId
    ) {
        requireCoordinatorOrAdmin(coordinatorId);

        IncidentAssignment assignment = assignmentRepository
                .findByIncident_Id(incidentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Incident assignment not found"
                        )
                );

        return toResponse(assignment);
    }

    @Transactional(readOnly = true)
    public AssignmentPageResponse getMyAssignments(
            Long responderId,
            int page,
            int size
    ) {
        requireResponder(responderId);

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page must be nonnegative and size must be 1-100"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Order.desc("assignedAt"),
                        Sort.Order.desc("id")
                )
        );

        Page<IncidentAssignment> results =
                assignmentRepository.findByResponder_Id(
                        responderId,
                        pageable
                );

        return new AssignmentPageResponse(
                results.getContent()
                        .stream()
                        .map(this::toResponse)
                        .toList(),
                results.getNumber(),
                results.getSize(),
                results.getTotalElements(),
                results.getTotalPages()
        );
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

        if (user.getRole() != Role.ADMIN
                && user.getRole() != Role.COORDINATOR) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Coordinator or administrator required"
            );
        }
    }

    private void requireResponderForAssignment(Long userId) {

        AppUser user = userRepository.findByIdForUpdate(userId)
                .filter(AppUser::isEnabled)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Responder account is invalid or disabled"
                        )
                );

        if (user.getRole() != Role.RESPONDER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Assigned user must have the RESPONDER role"
            );
        }
    }

    private void requireResponder(Long userId) {
        AppUser user = userRepository.findById(userId)
                .filter(AppUser::isEnabled)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Responder account is invalid or disabled"
                        )
                );

        if (user.getRole() != Role.RESPONDER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Assigned user must have the RESPONDER role"
            );
        }
    }

    private IncidentAssignmentResponse toResponse(
            IncidentAssignment assignment
    ) {
        Incident incident = assignment.getIncident();
        AppUser responder = assignment.getResponder();

        return new IncidentAssignmentResponse(
                assignment.getId(),
                incident.getId(),
                incident.getTitle(),
                incident.getLocationText(),
                incident.getSeverity(),
                incident.getStatus(),
                responder.getId(),
                responder.getFullName(),
                assignment.getAssignedBy().getId(),
                assignment.getAssignedAt()
        );
    }
}
