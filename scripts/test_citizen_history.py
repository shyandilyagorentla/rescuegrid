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

    body = (
        json.dumps(payload).encode()
        if payload is not None else None
    )

    request = urllib.request.Request(
        BASE + path,
        method=method,
        headers=headers,
        data=body
    )

    try:
        with urllib.request.urlopen(request, timeout=12) as response:
            content = response.read()
            return (
                response.status,
                json.loads(content) if content else {}
            )
    except urllib.error.HTTPError as error:
        return error.code, {}


def create_citizen(label):
    email = f"rg-history-{label}-{RUN}@example.com"

    status, user = api(
        "/api/auth/register",
        "POST",
        {
            "fullName": f"History Test {label}",
            "email": email,
            "password": PASSWORD
        }
    )

    assert status == 201, f"Registration failed: {status}"

    user_id = int(user["id"])
    created_users.append((user_id, email))

    status, login = api(
        "/api/auth/login",
        "POST",
        {
            "email": email,
            "password": PASSWORD
        }
    )

    assert status == 200, f"Login failed: {status}"
    assert login["user"]["role"] == "CITIZEN"

    return user_id, login["accessToken"]


try:
    print("=== 1. CREATE TWO TEST CITIZENS ===")

    owner_id, owner_token = create_citizen("owner")
    other_id, other_token = create_citizen("other")

    print("PASS: Both citizens registered and authenticated")

    print("\n=== 2. CREATE SIMULATED INCIDENT ===")

    status, incident = api(
        "/api/incidents",
        "POST",
        {
            "title": "TEST ONLY - Citizen timeline",
            "description": (
                "Synthetic emergency report created for "
                "citizen history access testing."
            ),
            "locationText": "Synthetic Test Location - No Dispatch",
            "severity": "MEDIUM"
        },
        owner_token
    )

    assert status == 201
    assert incident["status"] == "REPORTED"
    assert incident["reportedById"] == owner_id

    incident_id = int(incident["id"])
    history_path = f"/api/incidents/{incident_id}/history"

    print("PASS: Incident created")
    print("Incident ID:", incident_id)

    print("\n=== 3. OWNER READS INCIDENT TIMELINE ===")

    status, history = api(
        history_path,
        token=owner_token
    )

    assert status == 200, f"Owner history HTTP: {status}"
    assert len(history) == 1

    event = history[0]

    assert event["incidentId"] == incident_id
    assert event["changedById"] == owner_id
    assert event["previousStatus"] is None
    assert event["newStatus"] == "REPORTED"
    assert event["changedAt"]

    print("PASS: Owner can read incident history")
    print("History HTTP:", status)
    print("Recorded status:", event["newStatus"])

    print("\n=== 4. BLOCK OTHER CITIZEN ===")

    status, _ = api(
        history_path,
        token=other_token
    )

    assert status == 404, f"Expected 404, got {status}"

    print("PASS: Other citizen cannot view history")
    print("HTTP:", status)

    print("\n=== 5. CHECK NONEXISTENT INCIDENT ===")

    status, _ = api(
        "/api/incidents/999999999/history",
        token=owner_token
    )

    assert status == 404

    print("PASS: Unknown incident returns 404")

    print("\n=== 6. BLOCK ANONYMOUS ACCESS ===")

    status, _ = api(history_path)

    assert status == 401

    print("PASS: Anonymous history access blocked")

    print("\n=== 7. VERIFY POSTGRESQL ===")

    count = db(
        "SELECT COUNT(*) FROM incident_status_history "
        f"WHERE incident_id = {incident_id} "
        f"AND changed_by_id = {owner_id} "
        "AND previous_status IS NULL "
        "AND new_status = 'REPORTED';"
    )

    assert count == "1"

    print("PASS: Citizen history event persisted in PostgreSQL")

    print("\n====================================")
    print("ALL CITIZEN HISTORY CHECKS PASSED")
    print("====================================")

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
            print(f"WARNING: Cleanup failed: {error}")
