package com.rescuegrid.repository;

import com.rescuegrid.entity.Incident;
import com.rescuegrid.enums.IncidentStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IncidentRepository
        extends JpaRepository<Incident, Long> {

    Optional<Incident> findByIdAndReportedBy_Id(
            Long incidentId,
            Long citizenId
    );


    List<Incident> findByReportedBy_IdOrderByCreatedAtDesc(
            Long reportedById
    );

    List<Incident> findByStatusOrderByCreatedAtDesc(
            IncidentStatus status
    );

    Page<Incident> findByStatus(
            IncidentStatus status,
            Pageable pageable
    );

    @Modifying(
            flushAutomatically = true,
            clearAutomatically = true
    )
    @Query("""
        UPDATE Incident i
           SET i.status = :newStatus,
               i.updatedAt = :updatedAt
         WHERE i.id = :incidentId
           AND i.status = :expectedStatus
        """)
    int transitionStatusIfCurrent(
            @Param("incidentId") Long incidentId,
            @Param("expectedStatus") IncidentStatus expectedStatus,
            @Param("newStatus") IncidentStatus newStatus,
            @Param("updatedAt") Instant updatedAt
    );
}
