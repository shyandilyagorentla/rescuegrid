package com.rescuegrid.dto.assignment;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AssignIncidentRequest(
        @NotNull
        @Positive
        Long responderId
) {
}
