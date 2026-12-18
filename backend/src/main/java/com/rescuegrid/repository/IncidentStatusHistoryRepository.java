package com.rescuegrid.repository;

import com.rescuegrid.entity.IncidentStatusHistory;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface IncidentStatusHistoryRepository
        extends JpaRepository<IncidentStatusHistory, Long> {

    List<IncidentStatusHistory> findByIncidentIdOrderByIdAsc(
            Long incidentId
    );
}
