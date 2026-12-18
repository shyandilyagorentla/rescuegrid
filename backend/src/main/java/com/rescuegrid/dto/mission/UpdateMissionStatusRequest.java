package com.rescuegrid.dto.mission;

import com.rescuegrid.enums.IncidentStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateMissionStatusRequest(
        @NotNull IncidentStatus status
) {
}
