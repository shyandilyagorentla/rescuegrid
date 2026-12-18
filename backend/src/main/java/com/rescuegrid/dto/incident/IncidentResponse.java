package com.rescuegrid.dto.incident;

import com.rescuegrid.enums.IncidentSeverity;
import com.rescuegrid.enums.IncidentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record IncidentResponse(
        Long id,
        String title,
        String description,
        String locationText,
        BigDecimal latitude,
        BigDecimal longitude,
        IncidentSeverity severity,
        IncidentStatus status,
        Long reportedById,
        Instant createdAt,
        Instant updatedAt
) {
}
