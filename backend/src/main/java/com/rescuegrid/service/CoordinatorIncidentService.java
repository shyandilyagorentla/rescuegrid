package com.rescuegrid.service;

import com.rescuegrid.dto.incident.*;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.entity.Incident;
import com.rescuegrid.entity.IncidentReviewAudit;
import com.rescuegrid.entity.IncidentStatusHistory;
import com.rescuegrid.enums.*;
import com.rescuegrid.repository.*;

import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CoordinatorIncidentService {

    private final IncidentRepository incidentRepository;
    private final AppUserRepository userRepository;
    private final IncidentReviewAuditRepository auditRepository;
    private final IncidentStatusHistoryRepository historyRepository;

    public CoordinatorIncidentService(
            IncidentRepository incidentRepository,
            AppUserRepository userRepository,
            IncidentReviewAuditRepository auditRepository,
            IncidentStatusHistoryRepository historyRepository
    ) {
        this.incidentRepository = incidentRepository;
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public IncidentPageResponse listIncidents(
            Long reviewerId,
            IncidentStatus status,
            int page,
            int size
    ) {
        requireCoordinatorOrAdmin(reviewerId);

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
                        Sort.Order.desc("createdAt"),
                        Sort.Order.desc("id")
                )
        );

        Page<Incident> results = status == null
                ? incidentRepository.findAll(pageable)
                : incidentRepository.findByStatus(status, pageable);

        return new IncidentPageResponse(
                results.getContent().stream()
                        .map(this::toResponse)
                        .toList(),
                results.getNumber(),
                results.getSize(),
                results.getTotalElements(),
                results.getTotalPages()
        );
    }

    @Transactional
    public IncidentResponse reviewIncident(
            Long incidentId,
            ReviewIncidentRequest request,
            Long reviewerId
    ) {
        requireCoordinatorOrAdmin(reviewerId);

        if (request == null || request.decision() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review decision is required"
            );
        }

        IncidentStatus newStatus =
                request.decision() == IncidentReviewDecision.VERIFY
                        ? IncidentStatus.VERIFIED
                        : IncidentStatus.REJECTED;

        int updated = incidentRepository.transitionStatusIfCurrent(
                incidentId,
                IncidentStatus.REPORTED,
                newStatus,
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
                    "Incident has already been reviewed"
            );
        }

        IncidentReviewAudit audit = new IncidentReviewAudit(
                incidentId,
                reviewerId,
                request.decision(),
                IncidentStatus.REPORTED,
                newStatus
        );

        auditRepository.saveAndFlush(audit);

        historyRepository.saveAndFlush(
                new IncidentStatusHistory(
                        incidentId,
                        reviewerId,
                        IncidentStatus.REPORTED,
                        newStatus
                )
        );

        Incident updatedIncident = incidentRepository
                .findById(incidentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Incident not found"
                        )
                );

        return toResponse(updatedIncident);
    }

    @Transactional(readOnly = true)
    public List<IncidentReviewAuditResponse> reviewHistory(
            Long incidentId,
            Long reviewerId
    ) {
        requireCoordinatorOrAdmin(reviewerId);

        if (!incidentRepository.existsById(incidentId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Incident not found"
            );
        }

        return auditRepository
                .findByIncidentIdOrderByIdAsc(incidentId)
                .stream()
                .map(audit -> new IncidentReviewAuditResponse(
                        audit.getId(),
                        audit.getIncidentId(),
                        audit.getReviewerId(),
                        audit.getDecision(),
                        audit.getPreviousStatus(),
                        audit.getNewStatus(),
                        audit.getReviewedAt()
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
