package com.rescuegrid.dto.assignment;

import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;

import java.time.Instant;

public record IncidentAssignmentResponse(
        Long id,
        Long incidentId,
        String incidentTitle,
        String locationText,
        IncidentSeverity severity,
        IncidentStatus status,
        Long responderId,
        String responderName,
        Long assignedById,
        Instant assignedAt
) {
}
