package com.rescuegrid.dto.incident;

import com.rescuegrid.enums.IncidentReviewDecision;
import jakarta.validation.constraints.NotNull;

public record ReviewIncidentRequest(
        @NotNull IncidentReviewDecision decision
) {
}
