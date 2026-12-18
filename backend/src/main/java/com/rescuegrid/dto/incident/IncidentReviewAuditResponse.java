package com.rescuegrid.dto.incident;

import com.rescuegrid.enums.IncidentReviewDecision;
import com.rescuegrid.enums.IncidentStatus;

import java.time.Instant;

public record IncidentReviewAuditResponse(
        Long id,
        Long incidentId,
        Long reviewerId,
        IncidentReviewDecision decision,
        IncidentStatus previousStatus,
        IncidentStatus newStatus,
        Instant reviewedAt
) {
}
