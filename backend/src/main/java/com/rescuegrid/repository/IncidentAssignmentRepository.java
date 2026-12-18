package com.rescuegrid.repository;

import com.rescuegrid.entity.IncidentAssignment;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IncidentAssignmentRepository
        extends JpaRepository<IncidentAssignment, Long> {

    Optional<IncidentAssignment> findByIncident_Id(
            Long incidentId
    );

    boolean existsByIncident_Id(
            Long incidentId
    );

    Page<IncidentAssignment> findByResponder_Id(
            Long responderId,
            Pageable pageable
    );

    boolean existsByResponder_IdAndIncident_StatusIn(
            Long responderId,
            java.util.Collection<com.rescuegrid.enums.IncidentStatus> statuses
    );
}
