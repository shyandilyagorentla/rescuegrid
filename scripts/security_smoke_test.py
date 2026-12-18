import os
import getpass
import json
import secrets
import urllib.request
import urllib.error
import uuid

BASE_URL = os.environ.get("RESCUEGRID_BASE_URL", "http://localhost:8084").rstrip("/")
passed = 0


def request(method, path, token=None, body=None):
    headers = {"Accept": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    data = None

    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()

    req = urllib.request.Request(
        BASE_URL + path,
        data=data,
        headers=headers,
        method=method,
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else None

    except urllib.error.HTTPError as error:
        return error.code, None


def check(label, actual, expected):
    global passed

    allowed = (
        expected if isinstance(expected, tuple)
        else (expected,)
    )

    if actual not in allowed:
        print(f"FAIL | {label}: HTTP {actual}, expected {allowed}")
        raise RuntimeError(label)

    passed += 1
    print(f"PASS | {label}: HTTP {actual}")


def main():
    print("===== RESCUEGRID SECURITY TESTS =====")

    admin_password = getpass.getpass(
        "Administrator password: "
    )

    status, result = request(
        "POST",
        "/api/auth/login",
        body={
            "email": "admin@rescuegrid.example",
            "password": admin_password,
        },
    )

    check("Administrator login", status, 200)

    admin_token = result["accessToken"]

    status, _ = request(
        "GET", "/api/admin/users/directory"
    )

    check("Anonymous admin access rejected", status, 401)

    status, _ = request(
        "GET", "/api/users/me", "invalid-token"
    )

    check("Invalid JWT rejected", status, 401)

    parts = admin_token.split(".")
    signature = parts[2]

    parts[2] = (
        ("B" if signature[0] == "A" else "A")
        + signature[1:]
    )

    status, _ = request(
        "GET", "/api/users/me", ".".join(parts)
    )

    check("Modified JWT rejected", status, 401)

    email = (
        f"security-test-{uuid.uuid4().hex[:12]}"
        "@example.com"
    )

    password = "Rg!9-" + secrets.token_hex(16)

    credentials = {
        "email": email,
        "password": password,
    }

    user_id = None
    disabled = False

    try:
        status, result = request(
            "POST",
            "/api/auth/register",
            body={
                "fullName": "Security Smoke Test",
                **credentials,
            },
        )

        check("Disposable citizen registration", status, (200, 201))

        user_id = result["id"]

        status, result = request(
            "POST",
            "/api/auth/login",
            body=credentials,
        )

        check("Citizen login", status, 200)

        user_token = result["accessToken"]

        status, _ = request(
            "GET", "/api/incidents/my", user_token
        )

        check("Citizen incident access", status, 200)

        status, _ = request(
            "GET", "/api/admin/users/directory", user_token
        )

        check("Citizen admin access denied", status, 403)

        status, _ = request(
            "GET", "/api/coordinator/incidents", user_token
        )

        check("Citizen coordinator access denied", status, 403)

        status, _ = request(
            "GET", "/api/responder/assignments/my", user_token
        )

        check("Citizen responder access denied", status, 403)

        status, _ = request(
            "GET", "/api/admin/audit/access", user_token
        )

        check("Citizen audit access denied", status, 403)

        access_path = f"/api/admin/users/{user_id}/access"

        status, _ = request(
            "PATCH",
            access_path,
            user_token,
            {"role": "ADMIN", "enabled": True},
        )

        check("Citizen privilege escalation denied", status, 403)

        status, _ = request(
            "PATCH",
            access_path,
            admin_token,
            {"role": "COORDINATOR", "enabled": True},
        )

        check("Administrator changes user role", status, 200)

        status, _ = request(
            "GET", "/api/coordinator/incidents", user_token
        )

        check("Existing JWT reflects coordinator role", status, 200)

        status, _ = request(
            "GET", "/api/admin/audit/access", user_token
        )

        check("Coordinator admin access denied", status, 403)

        status, _ = request(
            "PATCH",
            access_path,
            admin_token,
            {"role": "RESPONDER", "enabled": True},
        )

        check("Responder role assigned", status, 200)

        status, _ = request(
            "GET", "/api/responder/assignments/my", user_token
        )

        check("Responder assignment access", status, 200)

        status, _ = request(
            "GET", "/api/coordinator/incidents", user_token
        )

        check("Responder coordinator access denied", status, 403)

        status, _ = request(
            "PATCH",
            access_path,
            admin_token,
            {"role": "CITIZEN", "enabled": False},
        )

        check("Administrator disables account", status, 200)
        disabled = True

        status, _ = request(
            "GET", "/api/users/me", user_token
        )

        check("Disabled account JWT rejected", status, 401)

        status, _ = request(
            "POST", "/api/auth/login", body=credentials
        )

        check("Disabled account login rejected", status, 401)

        status, _ = request(
            "PATCH",
            access_path,
            admin_token,
            {"role": "CITIZEN", "enabled": True},
        )

        check("Administrator enables account", status, 200)
        disabled = False

        status, _ = request(
            "POST", "/api/auth/login", body=credentials
        )

        check("Re-enabled account login succeeds", status, 200)

        status, _ = request(
            "PATCH",
            access_path,
            admin_token,
            {"role": "CITIZEN", "enabled": False},
        )

        check("Disposable test account disabled", status, 200)
        disabled = True

        status, audit = request(
            "GET",
            f"/api/admin/audit/access?userId={user_id}",
            admin_token,
        )

        check("Administrator audit access", status, 200)

        assert audit["totalElements"] == 5, (
            "Expected five administrative audit events"
        )

        print("PASS | All five audit events persisted")

        print("\n===== SECURITY TEST SUMMARY =====")
        print(f"HTTP checks passed: {passed}")
        print("Audit persistence: PASSED")
        print("RESULT: SUCCESS")

    finally:
        if user_id is not None and not disabled:
            status, _ = request(
                "PATCH",
                f"/api/admin/users/{user_id}/access",
                admin_token,
                {"role": "CITIZEN", "enabled": False},
            )

            print(f"Test account cleanup: HTTP {status}")


if __name__ == "__main__":
    main()
