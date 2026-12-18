package com.rescuegrid.dto.incident;

import com.rescuegrid.enums.IncidentStatus;

import java.time.Instant;

public record IncidentStatusHistoryResponse(
        Long id,
        Long incidentId,
        Long changedById,
        IncidentStatus previousStatus,
        IncidentStatus newStatus,
        Instant changedAt
) {
}
