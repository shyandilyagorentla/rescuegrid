# RescueGrid API Reference

## Base URL

Docker deployment:

http://localhost:8085/api

Local backend development:

http://localhost:8084/api

## Authentication

Protected endpoints require a valid JWT.

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

User roles and account status are verified against
the database during authenticated requests.

## Authentication Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/users/me | Authenticated |

### Registration

```json
{
  "fullName": "Demo Citizen",
  "email": "citizen@example.com",
  "password": "<your-password>"
}
```

Public registration creates CITIZEN accounts only.

### Login

```json
{
  "email": "citizen@example.com",
  "password": "<your-password>"
}
```

Successful authentication returns an access token,
token information and authenticated user details.

## Citizen Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/incidents | Report an incident |
| GET | /api/incidents/my | List personal incidents |
| GET | /api/incidents/{incidentId}/history | Retrieve incident history |

Required role: CITIZEN.

### Create Incident

```json
{
  "title": "Synthetic emergency incident",
  "description": "Demonstration incident for testing.",
  "locationText": "Synthetic Test Area",
  "severity": "HIGH"
}
```

Latitude and longitude are optional and must be
provided together when used.

Supported severity values:

- LOW
- MEDIUM
- HIGH
- CRITICAL

## Coordinator Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/coordinator/incidents | List incidents |
| PATCH | /api/coordinator/incidents/{id}/review | Verify or reject incident |
| GET | /api/coordinator/incidents/{id}/reviews | Retrieve review history |
| POST | /api/coordinator/incidents/{incidentId}/assign | Assign responder |
| GET | /api/coordinator/incidents/{incidentId}/assignment | Retrieve assignment |
| PATCH | /api/coordinator/incidents/{incidentId}/close | Close resolved incident |
| GET | /api/coordinator/incidents/{incidentId}/history | Retrieve status history |
| GET | /api/coordinator/responders | List enabled responders |

Required role: ADMIN or COORDINATOR.

### Review Incident

```json
{
  "decision": "VERIFY"
}
```

Supported decisions: VERIFY and REJECT.

### Assign Responder

```json
{
  "responderId": 30
}
```

Only verified incidents can be assigned.
The responder must have an enabled RESPONDER account.

Each incident supports a maximum of one assignment.

## Responder Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/responder/assignments/my | List personal assignments |
| PATCH | /api/responder/assignments/{assignmentId}/status | Update mission progress |

Required role: RESPONDER.

### Start Mission

```json
{
  "status": "IN_PROGRESS"
}
```

### Resolve Mission

```json
{
  "status": "RESOLVED"
}
```

Responders can update only their own assignments.

## Administrator Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/admin/users | List users |
| GET | /api/admin/users/directory | Retrieve user directory |
| PATCH | /api/admin/users/{userId}/access | Update account access |
| GET | /api/admin/audit/access | Retrieve administrative audit history |

Required role: ADMIN.

### Update User Access

```json
{
  "role": "RESPONDER",
  "enabled": true
}
```

Administrator accounts are protected against
modification through this endpoint.

Responders with active missions cannot be disabled
or assigned a different role.

Successful changes create persistent audit records.

### Retrieve Audit History

```http
GET /api/admin/audit/access?page=0&size=20
```

Filter by affected user:

```http
GET /api/admin/audit/access?userId=30&page=0&size=20
```

## Pagination

Paginated endpoints use zero-based page numbers.

Example:

```http
GET /api/admin/users/directory?page=0&size=20
```

Audit history supports page sizes between 1 and 100.

## Application Health

```http
GET /actuator/health
```

Docker deployment exposes the health endpoint
through the Nginx reverse proxy.

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request or responder |
| 401 | Missing, expired or invalid authentication |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Business-rule or workflow conflict |
| 500 | Unexpected server error |

## Security Considerations

- Never publish access tokens or real credentials.
- Use synthetic incidents for demonstration.
- JWT validation includes signature, expiration and issuer.
- Existing JWT sessions reflect current database roles.
- Disabled accounts cannot authenticate.
- Administrative audit history is read-only through the API.
- Public deployment requires HTTPS.

Total application REST endpoints: 20.
