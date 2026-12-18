# RescueGrid Database Architecture

## Database Configuration

- Database engine: PostgreSQL 16
- Database name: rescuegrid_db
- Migration management: Flyway
- Application tables: 6
- Flyway migrations: 6
- Persistent storage: Docker named volume

## Entity Relationship Diagram

```mermaid
erDiagram
    APP_USERS ||--o{ INCIDENTS : reports
    APP_USERS ||--o{ INCIDENT_ASSIGNMENTS : responds
    APP_USERS ||--o{ INCIDENT_ASSIGNMENTS : assigns
    APP_USERS ||--o{ INCIDENT_REVIEW_AUDIT : reviews
    APP_USERS ||--o{ INCIDENT_STATUS_HISTORY : changes
    APP_USERS ||--o{ ADMIN_USER_ACCESS_AUDIT : administers
    APP_USERS ||--o{ ADMIN_USER_ACCESS_AUDIT : affected_user

    INCIDENTS ||--o| INCIDENT_ASSIGNMENTS : has
    INCIDENTS ||--o{ INCIDENT_REVIEW_AUDIT : reviewed
    INCIDENTS ||--o{ INCIDENT_STATUS_HISTORY : tracks

    APP_USERS {
        bigint id PK
        varchar full_name
        varchar email
        varchar password_hash
        varchar role
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }

    INCIDENTS {
        bigint id PK
        varchar title
        text description
        varchar location_text
        numeric latitude
        numeric longitude
        varchar severity
        varchar status
        bigint reported_by_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    INCIDENT_ASSIGNMENTS {
        bigint id PK
        bigint incident_id FK, UK
        bigint responder_id FK
        bigint assigned_by_id FK
        timestamptz assigned_at
    }

    INCIDENT_REVIEW_AUDIT {
        bigint id PK
        bigint incident_id FK
        bigint reviewer_id FK
        varchar decision
        varchar previous_status
        varchar new_status
        timestamptz reviewed_at
    }

    INCIDENT_STATUS_HISTORY {
        bigint id PK
        bigint incident_id FK
        bigint changed_by_id FK
        varchar previous_status
        varchar new_status
        timestamptz changed_at
    }

    ADMIN_USER_ACCESS_AUDIT {
        bigint id PK
        bigint administrator_id FK
        bigint user_id FK
        varchar previous_role
        varchar new_role
        boolean previous_enabled
        boolean new_enabled
        timestamptz created_at
    }
```

## Database Migrations

| Version | Migration | Purpose |
|---|---|---|
| V1 | create_app_users | Authentication and user accounts |
| V2 | create_incidents | Emergency incident reporting |
| V3 | create_incident_review_audit | Coordinator review records |
| V4 | create_incident_assignments | Responder assignment records |
| V5 | create_incident_status_history | Incident lifecycle history |
| V6 | admin_user_access_audit | Administrative access changes |

Flyway maintains its own flyway_schema_history table.

## Data Integrity

### User Accounts

- Unique case-insensitive email addresses.
- Role values restricted to supported application roles.
- Passwords stored as hashes.
- Account enabled status controls access.

### Incidents

- Valid incident severity and status values.
- Required title, description and location.
- Latitude between -90 and 90.
- Longitude between -180 and 180.
- Coordinates must both be present or both absent.
- Foreign-key relationship to reporting citizen.

### Assignments

- One assignment per incident.
- Foreign-key relationships to responder and assigning user.
- Responder access checked within a transaction.

### Audit Records

- Incident review decisions must match resulting status.
- Incident status history validates permitted transitions.
- Administrative audit records require an actual access change.
- Audit timestamps are stored with timezone information.

## Transaction and Concurrency Management

The application uses Spring-managed transactions
and PostgreSQL row-level locking.

Both administrative account changes and responder
assignments acquire a pessimistic write lock on
the affected responder account.

This prevents conflicting concurrent operations.

Incident assignment additionally uses an atomic
conditional status update to prevent competing
assignments of the same incident.

Two PostgreSQL concurrency integration tests verify
both transaction ordering scenarios.

## Indexing Strategy

Indexes support:

- Case-insensitive account email lookup.
- Citizen incident retrieval.
- Incident status and severity filtering.
- Responder assignment history.
- Coordinator assignment history.
- Incident review history.
- Incident status history.
- Administrative audit lookup.

## Data Persistence

Docker stores PostgreSQL data in:

rescuegrid_rescuegrid_pgdata

Container storage path:

/var/lib/postgresql/data

Application containers may be recreated without
deleting the named PostgreSQL volume.

## Database Backup

```bash
umask 077

docker compose exec -T postgres \
  pg_dump -U rescuegrid_user -d rescuegrid_db \
  > "$HOME/rescuegrid_backup.sql"
```

Store database backups securely.

Never commit database dumps containing user information
or password hashes to a public repository.

## Operational Limitations

Administrative audit logging records changes made
through the application service.

Direct database modifications bypass this service.
The audit tables are not independently tamper-proof.

Production use requires restricted database access,
secure backups and additional operational controls.
