package com.rescuegrid.entity;

import com.rescuegrid.enums.IncidentReviewDecision;
import com.rescuegrid.enums.IncidentStatus;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "incident_review_audit")
public class IncidentReviewAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "incident_id", nullable = false)
    private Long incidentId;

    @Column(name = "reviewer_id", nullable = false)
    private Long reviewerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, length = 10)
    private IncidentReviewDecision decision;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_status", nullable = false, length = 30)
    private IncidentStatus previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", nullable = false, length = 30)
    private IncidentStatus newStatus;

    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    protected IncidentReviewAudit() {
    }

    public IncidentReviewAudit(
            Long incidentId,
            Long reviewerId,
            IncidentReviewDecision decision,
            IncidentStatus previousStatus,
            IncidentStatus newStatus
    ) {
        this.incidentId = incidentId;
        this.reviewerId = reviewerId;
        this.decision = decision;
        this.previousStatus = previousStatus;
        this.newStatus = newStatus;
    }

    @PrePersist
    public void onCreate() {
        if (reviewedAt == null) {
            reviewedAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getIncidentId() {
        return incidentId;
    }

    public Long getReviewerId() {
        return reviewerId;
    }

    public IncidentReviewDecision getDecision() {
        return decision;
    }

    public IncidentStatus getPreviousStatus() {
        return previousStatus;
    }

    public IncidentStatus getNewStatus() {
        return newStatus;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }
}
