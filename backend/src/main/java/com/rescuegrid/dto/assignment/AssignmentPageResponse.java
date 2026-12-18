package com.rescuegrid.dto.assignment;

import java.util.List;

public record AssignmentPageResponse(
        List<IncidentAssignmentResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
