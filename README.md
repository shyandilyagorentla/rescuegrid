# RescueGrid

### Disaster Response & Emergency Coordination Platform

![RescueGrid project cover](docs/branding/project-cover.svg)

[![RescueGrid CI](https://github.com/shyandilyagorentla/rescuegrid/actions/workflows/ci.yml/badge.svg)](https://github.com/shyandilyagorentla/rescuegrid/actions/workflows/ci.yml)

![Java 21](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-6DB33F?style=flat-square)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square)
![Spring Security](https://img.shields.io/badge/Spring%20Security-6DB33F?style=flat-square)
![JUnit](https://img.shields.io/badge/JUnit-25A162?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-92_Passed-success)

RescueGrid is a full-stack disaster response coordination
platform designed to streamline emergency incident reporting,
verification, responder assignment and mission management.

The platform provides role-specific workspaces, secure
authentication, transactional incident management and
administrative accountability through persistent audit records.

## Overview

RescueGrid connects citizens, emergency coordinators,
responders and administrators through a centralized
incident management workflow.

Its architecture emphasizes security, data integrity,
concurrency control and containerized deployment.

## Key Features

### Citizen Workspace

- Emergency incident reporting
- Incident severity classification
- Optional geographical coordinates
- Personal incident tracking
- Incident status history
- Search and status filtering

### Coordinator Workspace

- Incident verification and rejection
- Responder directory
- Emergency responder assignment
- Active mission monitoring
- Resolved incident review
- Incident closure
- Incident review history

### Responder Workspace

- Assigned mission dashboard
- Active mission management
- Mission progress updates
- Incident resolution
- Completed mission history

### Administrator Workspace

- User management
- Role-based permission management
- Account activation and deactivation
- Administrative incident monitoring
- Application health monitoring
- Searchable administrative audit history

## Incident Lifecycle

```mermaid
stateDiagram-v2
    [*] --> REPORTED

    REPORTED --> VERIFIED
    REPORTED --> REJECTED

    VERIFIED --> ASSIGNED
    ASSIGNED --> IN_PROGRESS
    IN_PROGRESS --> RESOLVED
    RESOLVED --> CLOSED

    REJECTED --> [*]
    CLOSED --> [*]
```

Incident transitions are validated on the backend to
prevent unauthorized or invalid workflow changes.

## System Architecture

```mermaid
flowchart TD
    U[Users] --> N[Nginx Reverse Proxy]

    N --> R[React Application]
    N --> A[Spring Boot REST API]

    A --> S[Spring Security and JWT]
    A --> B[Business Services]

    B --> J[Spring Data JPA]
    B --> AU[Administrative Audit Logging]

    J --> P[(PostgreSQL)]
    AU --> P

    F[Flyway Migrations] --> P
    P --> V[Persistent Docker Volume]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, Lucide React |
| Backend | Java 21, Spring Boot |
| Security | Spring Security, JWT, BCrypt |
| Persistence | Spring Data JPA, Hibernate |
| Database | PostgreSQL 16 |
| Database migrations | Flyway |
| Testing | JUnit, Mockito, Spring Boot Test |
| Deployment | Docker, Docker Compose |
| Reverse proxy | Nginx |
| Monitoring | Spring Boot Actuator |

## Security Architecture

RescueGrid implements:

- JWT-based stateless authentication
- HS256 token signature validation
- Token expiration and issuer validation
- BCrypt password hashing
- Role-based access control
- Database-backed user authorization
- Immediate enforcement of role changes
- Disabled account access restrictions
- Administrator account protection
- Privilege escalation prevention
- Input validation
- Transactional audit logging
- Pessimistic database row locking
- Atomic incident status transitions

Account access changes and responder assignments
are serialized using PostgreSQL row-level locking.

This prevents administrators from disabling responders
with active missions and prevents assignments to
disabled responder accounts.

Administrative access changes are recorded with
previous and updated roles, account statuses,
administrator IDs and timestamps.

## Database Design

The PostgreSQL schema is managed through versioned
Flyway migrations.

| Table | Purpose |
|---|---|
| app_users | User accounts, roles and access status |
| incidents | Emergency incident records |
| incident_assignments | Responder assignments |
| incident_status_history | Incident lifecycle history |
| incident_review_audit | Coordinator review history |
| admin_user_access_audit | Administrative access changes |
| flyway_schema_history | Database migration history |

## Project Structure

```text
rescuegrid/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/rescuegrid/
│   │   │   │   ├── controller/
│   │   │   │   ├── dto/
│   │   │   │   ├── entity/
│   │   │   │   ├── enums/
│   │   │   │   ├── repository/
│   │   │   │   └── service/
│   │   │   └── resources/
│   │   │       └── db/migration/
│   │   └── test/
│   ├── Dockerfile
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── citizen/
│   │   │   ├── coordinator/
│   │   │   └── responder/
│   │   ├── layouts/
│   │   ├── routes/
│   │   ├── services/
│   │   └── types/
│   ├── Dockerfile
│   └── nginx.conf
├── scripts/
│   └── security_smoke_test.py
├── docker-compose.yml
├── .env.example
└── README.md
```

## Application Screenshots

### Homepage

![Homepage](docs/screenshots/homepage.png)

### Secure Authentication

![Secure Authentication](docs/screenshots/login.png)

### Administrator Dashboard

![Administrator Dashboard](docs/screenshots/admin-dashboard-overview.png)

### Administrator Analytics

![Administrator Analytics](docs/screenshots/admin-dashboard-metrics.png)

### Recent User Accounts

![Recent User Accounts](docs/screenshots/admin-dashboard-recent-users.png)

### User Management

![User Management](docs/screenshots/user-management.png)

### Administrative Audit History

![Administrative Audit History](docs/screenshots/audit-history.png)

### Coordinator Dashboard

![Coordinator Dashboard](docs/screenshots/coordinator-dashboard.png)

### Responder Dashboard

![Responder Dashboard](docs/screenshots/responder-dashboard.png)

### Citizen Dashboard

![Citizen Dashboard](docs/screenshots/citizen-dashboard.png)

## Technical Documentation

- [REST API Reference](docs/API.md)
- [Database Architecture and ER Diagram](docs/DATABASE.md)

## Getting Started

### Prerequisites

- Docker
- Docker Compose
- OpenSSL
- Git

Java and Node.js do not need to be installed locally
when running the Docker deployment.

### Environment Configuration

From the repository root, create a local environment file:

```bash
cp .env.example .env
```

Generate a database password:

```bash
openssl rand -hex 24
```

Generate a Base64-encoded JWT signing secret:

```bash
openssl rand -base64 32
```

Replace the corresponding placeholders in `.env`.

Never commit real credentials or JWT signing secrets.

If using an existing PostgreSQL volume, retain its
original database password.

### Start the Application

```bash
docker compose up -d --build --wait
```

Open the application:

http://localhost:8085

### Service Configuration

| Service | Address |
|---|---|
| Web application | http://localhost:8085 |
| Health endpoint | http://localhost:8085/actuator/health |
| Backend | Internal Docker port 8084 |
| PostgreSQL | Local port 5435 |

### Initial Administrator Setup

For a fresh local development installation, register an
account using `admin@rescuegrid.example` through the
registration page.

Then, as the local database operator, promote the account:

```bash
docker compose exec -T postgres psql \
  -U rescuegrid_user \
  -d rescuegrid_db \
  -c "UPDATE app_users SET role = 'ADMIN'
      WHERE email = 'admin@rescuegrid.example'
      AND role = 'CITIZEN';"
```

Sign in again using the registered credentials.

Use the Administrator workspace to manage coordinator
and responder accounts.

This database bootstrap operation is intended only for
local initialization. Direct SQL modifications bypass
application-level administrative audit logging.

## Testing and Quality Assurance

Latest verified development results:

| Verification | Result |
|---|---|
| Backend automated tests | 92 passed |
| Backend test failures | 0 |
| Backend test errors | 0 |
| Concurrent transaction tests | 2 passed, included in the 92 |
| Direct HTTP security checks | 25 passed |
| Containerized HTTP security checks | 25 passed |
| Frontend route checks | 8 passed |
| Frontend production build | Successful |
| ESLint | Passed |
| Docker service health | 3/3 healthy |

### Run Backend Tests

With the local development PostgreSQL container running:

```bash
docker compose up -d postgres

set -a
source .env
set +a

cd backend
./mvnw clean test
```

Java 21 is required for local backend development.

Run integration tests only against a development or
dedicated test database.

### Run Frontend Checks

```bash
cd frontend
npm ci
npm run build
npm run lint
```

Node.js 24 is recommended for this project.

### Run Containerized Security Tests

From the repository root:

```bash
RESCUEGRID_BASE_URL=http://localhost:8085 \
python3 scripts/security_smoke_test.py
```

The script requires the initialized local administrator
account and prompts for its password without displaying it.

It verifies authentication, authorization, account
restrictions, role changes and audit persistence.

The script creates a disposable test account and leaves
it disabled after successful execution.

## Docker Operations

Inspect container health:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f backend
```

Stop the application while preserving database data:

```bash
docker compose down
```

Avoid using `docker compose down -v` unless intentionally
deleting the database volume and all stored data.

## Engineering Highlights

- Role-specific full-stack application architecture
- Transactional emergency incident lifecycle
- Concurrent assignment protection
- Database-backed authorization
- Persistent administrative audit trails
- Version-controlled database migrations
- Multi-stage Docker image builds
- Non-root backend runtime
- Nginx reverse proxy
- Automated security verification

## Deployment Scope

The supplied Docker configuration is intended for local
development and demonstration.

A public production deployment requires additional
configuration, including HTTPS, production secret
management, monitoring, backups and operational security.

RescueGrid is a portfolio and educational project.
It is not a replacement for official emergency services.

## Future Enhancements

- Real-time emergency notifications
- Interactive geographical incident mapping
- Resource allocation and availability tracking
- Advanced operational analytics
- Multi-region incident coordination
- Automated CI/CD pipelines

## Author

**Shyandilya Gorentla**

Java Full Stack Developer

GitHub: https://github.com/shyandilyagorentla
