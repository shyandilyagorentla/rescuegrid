package com.rescuegrid.dto.mission;

import com.rescuegrid.enums.IncidentStatus;
import java.time.Instant;

public record MissionProgressResponse(
        Long assignmentId,
        Long incidentId,
        IncidentStatus status,
        Instant updatedAt
) {
}
