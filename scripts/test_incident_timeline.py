import json
import os
import secrets
import subprocess
import urllib.error
import urllib.request
import uuid

BASE = "http://localhost:8084"
ROOT = os.path.expanduser("~/Desktop/rescuegrid")
RUN = uuid.uuid4().hex[:12]
PASSWORD = secrets.token_urlsafe(24)
created_users = []


def db(sql):
    result = subprocess.run(
        [
            "docker", "compose", "exec", "-T", "postgres",
            "psql", "-X", "-q", "-A", "-t",
            "-v", "ON_ERROR_STOP=1",
            "-U", "rescuegrid_user",
            "-d", "rescuegrid_db",
            "-c", sql
        ],
        cwd=ROOT,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())

    return result.stdout.strip()


def api(path, method="GET", payload=None, token=None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = "Bearer " + token

    body = json.dumps(payload).encode() if payload is not None else None

    request = urllib.request.Request(
        BASE + path,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urllib.request.urlopen(request, timeout=12) as response:
            content = response.read()
            return response.status, json.loads(content) if content else {}
    except urllib.error.HTTPError as error:
        return error.code, {}


def register(role):
    email = f"rg-timeline-{role.lower()}-{RUN}@example.com"

    status, user = api(
        "/api/auth/register",
        "POST",
        {
            "fullName": f"Timeline Test {role}",
            "email": email,
            "password": PASSWORD
        }
    )

    assert status == 201, f"Registration failed: HTTP {status}"

    user_id = int(user["id"])
    created_users.append((user_id, email))

    if role != "CITIZEN":
        db(
            f"UPDATE app_users SET role = '{role}' "
            f"WHERE id = {user_id} AND email = '{email}';"
        )

        actual_role = db(
            f"SELECT role FROM app_users WHERE id = {user_id};"
        )

        assert actual_role == role

    status, login = api(
        "/api/auth/login",
        "POST",
        {"email": email, "password": PASSWORD}
    )

    assert status == 200, f"Login failed: HTTP {status}"
    assert login["user"]["role"] == role

    return user_id, login["accessToken"]


def require_status(status, expected, name):
    assert status == expected, (
        f"{name}: expected HTTP {expected}, got {status}"
    )


try:
    print("=== 1. CREATE AND AUTHENTICATE USERS ===")

    citizen_id, citizen_token = register("CITIZEN")
    coordinator_id, coordinator_token = register("COORDINATOR")
    responder_id, responder_token = register("RESPONDER")

    print("PASS: All three roles authenticated")

    print("\n=== 2. REPORT INCIDENT ===")

    status, incident = api(
        "/api/incidents",
        "POST",
        {
            "title": "TEST ONLY - Full timeline verification",
            "description": (
                "Synthetic emergency report for complete "
                "RescueGrid timeline testing."
            ),
            "locationText": "Synthetic Test Area - No Dispatch",
            "severity": "HIGH"
        },
        citizen_token
    )

    require_status(status, 201, "Report incident")

    incident_id = int(incident["id"])
    assert incident["status"] == "REPORTED"

    print("PASS: REPORTED")
    print("Incident ID:", incident_id)

    print("\n=== 3. VERIFY INCIDENT ===")

    status, incident = api(
        f"/api/coordinator/incidents/{incident_id}/review",
        "PATCH",
        {"decision": "VERIFY"},
        coordinator_token
    )

    require_status(status, 200, "Verify incident")
    assert incident["status"] == "VERIFIED"
    print("PASS: VERIFIED")

    print("\n=== 4. ASSIGN RESPONDER ===")

    status, assignment = api(
        f"/api/coordinator/incidents/{incident_id}/assign",
        "POST",
        {"responderId": responder_id},
        coordinator_token
    )

    require_status(status, 201, "Assign responder")
    assert assignment["status"] == "ASSIGNED"

    assignment_id = int(assignment["id"])
    print("PASS: ASSIGNED")

    mission_path = (
        f"/api/responder/assignments/{assignment_id}/status"
    )

    print("\n=== 5. START MISSION ===")

    status, mission = api(
        mission_path,
        "PATCH",
        {"status": "IN_PROGRESS"},
        responder_token
    )

    require_status(status, 200, "Start mission")
    assert mission["status"] == "IN_PROGRESS"
    print("PASS: IN_PROGRESS")

    print("\n=== 6. RESOLVE MISSION ===")

    status, mission = api(
        mission_path,
        "PATCH",
        {"status": "RESOLVED"},
        responder_token
    )

    require_status(status, 200, "Resolve mission")
    assert mission["status"] == "RESOLVED"
    print("PASS: RESOLVED")

    print("\n=== 7. CLOSE INCIDENT ===")

    status, incident = api(
        f"/api/coordinator/incidents/{incident_id}/close",
        "PATCH",
        token=coordinator_token
    )

    require_status(status, 200, "Close incident")
    assert incident["status"] == "CLOSED"
    print("PASS: CLOSED")

    print("\n=== 8. VERIFY SIX TIMELINE EVENTS ===")

    history_path = (
        f"/api/coordinator/incidents/{incident_id}/history"
    )

    status, history = api(
        history_path,
        token=coordinator_token
    )

    require_status(status, 200, "Read timeline")
    assert len(history) == 6, (
        f"Expected 6 events, found {len(history)}"
    )

    expected = [
        (None, "REPORTED", citizen_id),
        ("REPORTED", "VERIFIED", coordinator_id),
        ("VERIFIED", "ASSIGNED", coordinator_id),
        ("ASSIGNED", "IN_PROGRESS", responder_id),
        ("IN_PROGRESS", "RESOLVED", responder_id),
        ("RESOLVED", "CLOSED", coordinator_id)
    ]

    for index, (event, expected_event) in enumerate(
        zip(history, expected), start=1
    ):
        previous, current, actor_id = expected_event

        assert event["incidentId"] == incident_id
        assert event["previousStatus"] == previous
        assert event["newStatus"] == current
        assert event["changedById"] == actor_id
        assert event["changedAt"]

        print(f"PASS: Event {index} - {previous or 'NEW'} -> {current}")

    print("PASS: All six events have correct actors and timestamps")

    print("\n=== 9. CHECK ACCESS CONTROL ===")

    status, _ = api(history_path, token=citizen_token)
    require_status(status, 403, "Citizen history restriction")

    status, _ = api(history_path)
    require_status(status, 401, "Anonymous history restriction")

    print("PASS: Coordinator-only history access enforced")

    print("\n=== 10. VERIFY POSTGRESQL ===")

    history_count = db(
        "SELECT COUNT(*) FROM incident_status_history "
        f"WHERE incident_id = {incident_id};"
    )

    final_status = db(
        "SELECT status FROM incidents "
        f"WHERE id = {incident_id};"
    )

    assert history_count == "6"
    assert final_status == "CLOSED"

    print("PASS: Six history records persisted")
    print("PASS: Final incident status is CLOSED")

    print("\n=== 11. CHECK CITIZEN'S REPORT ===")

    status, reports = api(
        "/api/incidents/my",
        token=citizen_token
    )

    require_status(status, 200, "Citizen reports")

    assert any(
        item["id"] == incident_id
        and item["status"] == "CLOSED"
        for item in reports
    )

    print("PASS: Citizen sees CLOSED status")

    print("\n===================================")
    print("ALL INCIDENT TIMELINE CHECKS PASSED")
    print("===================================")

finally:
    print("\n=== CLEANUP ===")

    for user_id, email in created_users:
        try:
            db(
                "UPDATE app_users "
                "SET enabled = FALSE, "
                "updated_at = CURRENT_TIMESTAMP "
                f"WHERE id = {user_id} "
                f"AND email = '{email}';"
            )

            enabled = db(
                "SELECT enabled FROM app_users "
                f"WHERE id = {user_id};"
            )

            if enabled == "f":
                print(f"PASS: Test account {user_id} disabled")
            else:
                print(f"WARNING: Account {user_id} still enabled")

        except Exception as error:
            print(f"WARNING: Cleanup failed for {user_id}: {error}")
