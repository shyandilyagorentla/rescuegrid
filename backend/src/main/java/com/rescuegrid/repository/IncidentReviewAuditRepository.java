package com.rescuegrid.repository;

import com.rescuegrid.entity.IncidentReviewAudit;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface IncidentReviewAuditRepository
        extends JpaRepository<IncidentReviewAudit, Long> {

    List<IncidentReviewAudit> findByIncidentIdOrderByIdAsc(
            Long incidentId
    );
}
