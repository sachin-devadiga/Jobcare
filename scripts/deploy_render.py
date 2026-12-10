#!/usr/bin/env python3
"""Push backend secrets to Render and trigger a deploy.

Usage (Windows PowerShell):
    $env:RENDER_API_KEY = '<api key from Render dashboard>'
    python scripts/deploy_render.py                  # set env vars + deploy + verify
    python scripts/deploy_render.py --dry-run        # show what would change (no values)
    python scripts/deploy_render.py --skip-deploy    # only sync env vars

The API key is read from the environment only; it is never stored in the repo.
Values are read from backend/.env and are never printed.
"""

import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "backend" / ".env"
API = "https://api.render.com/v1"
SERVICE_NAME = "jobcare-backend"
HEALTH_PATH = "/api/health/"

# Only keys the application actually consumes are synced. Generated values
# (DJANGO_SECRET_KEY, JWT_SECRET_KEY, superuser password) stay on Render.
SYNC_KEYS = [
    "AUTH_OTP_PROVIDER",
    "AUTH_OTP_CHANNEL",
    "DIOTP_API_KEY",
    "DIOTP_BASE_URL",
    "DIOTP_CHANNEL",
    "DIOTP_PURPOSE",
    "DIOTP_TIMEOUT",
    "BREVO_API_KEY",
    "EMAIL_HOST",
    "EMAIL_PORT",
    "EMAIL_USE_TLS",
    "EMAIL_TIMEOUT",
    "DEFAULT_FROM_EMAIL",
    "EMAIL_FROM_NAME",
    "SARVAM_AI_API_KEY",
    "SARVAM_AI_BASE_URL",
    "SARVAM_STT_MODEL",
    "SARVAM_TTS_MODEL",
    "OPENAI_API_KEY",
    "OPENAI_MODEL",
    "EXOTEL_API_KEY",
    "EXOTEL_API_TOKEN",
    "EXOTEL_SID",
    "EXOTEL_SUBDOMAIN",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "GOOGLE_MAPS_API_KEY",
    "CORS_ALLOWED_ORIGINS",
    "FRONTEND_URL",
    "BACKEND_URL",
]


def load_local_env(path):
    values = {}
    if not path.exists():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key in SYNC_KEYS and value:
            values[key] = value
    return values


class Render:
    def __init__(self, api_key):
        self.session = requests.Session()
        self.session.headers.update({
            "Authorization": f"Bearer {api_key}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        })

    def _request(self, method, path, **kwargs):
        response = self.session.request(method, f"{API}{path}", timeout=60, **kwargs)
        if not response.ok:
            raise RuntimeError(
                f"{method} {path} failed: HTTP {response.status_code} "
                f"{response.text[:300]}"
            )
        return response.json() if response.content else None

    def find_service(self, name):
        cursor = None
        while True:
            path = "/services?limit=100"
            if cursor:
                path += f"&cursor={cursor}"
            data = self._request("GET", path)
            for entry in data:
                service = entry["service"]
                if service["name"] == name:
                    return service
            cursor = data[-1].get("cursor") if data else None
            if not cursor:
                break
        raise RuntimeError(f"Service '{name}' not found in this Render account")

    def get_env_vars(self, service_id):
        env_vars = {}
        cursor = None
        while True:
            path = f"/services/{service_id}/env-vars?limit=100"
            if cursor:
                path += f"&cursor={cursor}"
            data = self._request("GET", path)
            for entry in data:
                env_vars[entry["envVar"]["key"]] = entry["envVar"]["value"]
            cursor = data[-1].get("cursor") if data else None
            if not cursor:
                break
        return env_vars

    def set_env_vars(self, service_id, values):
        payload = [{"key": key, "value": value} for key, value in sorted(values.items())]
        self._request("PUT", f"/services/{service_id}/env-vars", json=payload)

    def trigger_deploy(self, service_id, commit_id=None):
        payload = {}
        if commit_id:
            payload["commitId"] = commit_id
        return self._request("POST", f"/services/{service_id}/deploys", json=payload)

    def get_deploy(self, service_id, deploy_id):
        return self._request("GET", f"/services/{service_id}/deploys/{deploy_id}")


def current_commit():
    try:
        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True
        ).strip()
    except (OSError, subprocess.CalledProcessError):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="print keys only, no API calls that mutate")
    parser.add_argument("--skip-deploy", action="store_true", help="sync env vars but do not trigger a deploy")
    parser.add_argument("--service-id", default=os.environ.get("RENDER_SERVICE_ID"))
    parser.add_argument("--service", default=SERVICE_NAME)
    parser.add_argument("--timeout", type=int, default=900, help="deploy wait timeout in seconds")
    args = parser.parse_args()

    local = load_local_env(ENV_FILE)
    if not local:
        print(f"No usable values found in {ENV_FILE.relative_to(ROOT)}")
        return 1

    print(f"Secrets found locally ({len(local)} keys): {', '.join(sorted(local))}")

    api_key = os.environ.get("RENDER_API_KEY")
    if not api_key:
        print("RENDER_API_KEY is not set. Export it from the Render dashboard first.")
        return 2

    render = Render(api_key)
    service_id = args.service_id
    if service_id:
        print(f"Using Render service id {service_id}")
    else:
        service = render.find_service(args.service)
        service_id = service["id"]
        print(f"Found service '{service['name']}' ({service_id})")

    existing = render.get_env_vars(service_id)
    merged = dict(existing)
    merged.update(local)
    changed = sorted(k for k in local if existing.get(k) != local[k])
    print(f"Env vars to update ({len(changed)}): {', '.join(changed) or 'none'}")

    if args.dry_run:
        print("Dry run complete; nothing was changed on Render.")
        return 0

    render.set_env_vars(service_id, merged)
    print("Environment variables synced to Render.")

    if args.skip_deploy:
        return 0

    commit = current_commit()
    deploy = render.trigger_deploy(service_id, commit)
    deploy_id = deploy["deploy"]["id"] if "deploy" in deploy else deploy["id"]
    print(f"Deploy triggered (id {deploy_id}, commit {commit or 'latest'}).")

    deadline = time.time() + args.timeout
    last_status = None
    while time.time() < deadline:
        result = render.get_deploy(service_id, deploy_id)
        deploy_data = result.get("deploy", result)
        status = deploy_data.get("status")
        if status != last_status:
            print(f"Deploy status: {status}")
            last_status = status
        if status in {"live", "build_failed", "update_failed", "canceled", "pre_deploy_failed"}:
            if status != "live":
                print(f"Deploy ended with status '{status}'. Check Render logs.")
                return 1
            break
        time.sleep(15)
    else:
        print(f"Timed out after {args.timeout}s waiting for deploy; last status: {last_status}")
        return 1

    url = f"https://{args.service}.onrender.com{HEALTH_PATH}"
    for attempt in range(12):
        try:
            response = requests.get(url, timeout=60)
            print(f"Health check {url}: HTTP {response.status_code} {response.text[:200]}")
            if response.ok:
                return 0
        except requests.RequestException as exc:
            print(f"Health check failed: {type(exc).__name__}")
        time.sleep(10)
    print("Backend is not healthy after deploy. Check Render logs.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
