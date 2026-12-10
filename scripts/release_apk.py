#!/usr/bin/env python3
"""
JobCare Voice — repeatable production APK release pipeline.

Stages implemented here:
  validate config -> build release APK -> verify signature -> extract version
  -> compute SHA-256 and size -> validate package name -> publish APK
  -> generate web manifest + backend manifest -> verify public URL/hash.

Secrets are never written to disk by this script and are never printed.
Signing identity is never changed: the project's existing release buildType
uses the already-distributed signing configuration.

Usage:
  python scripts/release_apk.py --upload-r2
  python scripts/release_apk.py --verify-url https://pub-a4be3ec63c3c410d8fe00e2a71451479.r2.dev/manifest.json
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MOBILE = ROOT / "frontend_mobile"
WEB = ROOT / "frontend_web"
BACKEND = ROOT / "backend"
ANDROID_SDK = Path(os.environ.get("ANDROID_HOME", r"C:\Users\sachi\AppData\Local\Android\Sdk"))
EXPECTED_PACKAGE = "com.jobcare.voice"
APK_NAME = "jobcare-employee.apk"
PUBLIC_APK = WEB / "public" / "downloads" / APK_NAME
PUBLIC_MANIFEST = WEB / "public" / "downloads" / "manifest.json"
BACKEND_MANIFEST = BACKEND / "release_manifest.json"
APP_ID = "employee"
# Public Cloudflare R2 bucket used for APK distribution.
R2_BUCKET = "jobcare-apk"
R2_PUBLIC_URL = "https://pub-a4be3ec63c3c410d8fe00e2a71451479.r2.dev"


def flutter_exe() -> str:
    found = shutil.which("flutter")
    if found:
        return found
    for candidate in [Path(r"C:\src\flutter\bin\flutter.bat"), Path(r"C:\flutter\bin\flutter.bat")]:
        if candidate.exists():
            return str(candidate)
    fail("flutter executable not found (add it to PATH or set FLUTTER_HOME)")


def run(cmd: list[str], *, capture: bool = False, cwd: Path | None = None) -> subprocess.CompletedProcess:
    if cmd and cmd[0] == "flutter":
        cmd = [flutter_exe()] + cmd[1:]
    print(f"+ {' '.join(str(c) for c in cmd)}")
    return subprocess.run(
        [str(c) for c in cmd],
        cwd=cwd or ROOT,
        text=True,
        encoding="utf-8",
        errors="replace",
        capture_output=capture,
        check=False,
    )


def fail(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    raise SystemExit(1)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def find_tool(name: str) -> Path | None:
    for p in (ANDROID_SDK / "build-tools").glob(f"*/{name}"):
        return p
    return None


def find_java() -> tuple[Path, Path] | None:
    candidates = [
        Path(r"C:\Program Files\Android\Android Studio\jbr\bin\java.exe"),
        Path(os.environ.get("JAVA_HOME", "")) / "bin" / "java.exe",
    ]
    for c in candidates:
        if c.exists():
            return c, c.parent.parent
    return None


def read_pubspec_version() -> tuple[str, int]:
    text = (MOBILE / "pubspec.yaml").read_text(encoding="utf-8")
    m = re.search(r"^version:\s*([0-9]+\.[0-9]+\.[0-9]+)\+([0-9]+)\s*$", text, re.M)
    if not m:
        fail("pubspec.yaml version must be in form 'X.Y.Z+build'")
    return m.group(1), int(m.group(2))


def read_production_api_url() -> str:
    env_url = os.environ.get("PRODUCTION_API_URL")
    if env_url:
        return env_url.rstrip("/")
    env_file = WEB / ".env.local"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("NEXT_PUBLIC_API_URL="):
                return line.split("=", 1)[1].strip().rstrip("/")
    fail("No production API URL (set PRODUCTION_API_URL or NEXT_PUBLIC_API_URL)")


def aapt_dump(apk: Path, aapt: Path) -> str:
    r = run([aapt, "dump", "badging", apk], capture=True)
    if r.returncode != 0:
        fail(f"aapt2 dump badging failed: {r.stderr[:500]}")
    return r.stdout or ""


def verify_signature(apk: Path) -> str:
    java = find_java()
    signer = ANDROID_SDK / "build-tools" / "35.0.0" / "lib" / "apksigner.jar"
    if not java or not signer.exists():
        fail("Java (Android Studio JBR) and apksigner.jar are required for signature verification")
    java_exe, java_home = java
    env = dict(os.environ)
    env["JAVA_HOME"] = str(java_home)
    env["PATH"] = str(java_exe.parent) + os.pathsep + env.get("PATH", "")
    r = subprocess.run(
        [str(java_exe), "-jar", str(signer), "verify", "--print-certs", str(apk)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
        timeout=180, env=env,
    )
    combined = (r.stdout or "") + "\n" + (r.stderr or "")
    # apksigner exits 0 only when the APK verifies; output wording varies by version.
    if r.returncode != 0:
        fail(f"APK signature verification failed: {combined[:500]}")
    if "certificate DN" not in combined:
        fail(f"APK signer certificate not reported: {combined[:500]}")
    print(combined.strip())
    return combined


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify-url", help="Verify a published manifest URL and APK hash")
    parser.add_argument("--upload-r2", action="store_true", help="Upload the APK to the public Cloudflare R2 bucket")
    args = parser.parse_args()

    if args.verify_url:
        import urllib.request
        request = urllib.request.Request(
            args.verify_url,
            headers={"User-Agent": "JobCare-Release-Verifier/1.0", "Accept": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        app = data["apps"][APP_ID]
        url = app["apkUrl"]
        print(f"Manifest OK: {data['updatedAt']} version={app['version']} code={app['versionCode']}")
        apk_request = urllib.request.Request(
            url,
            headers={"User-Agent": "JobCare-Release-Verifier/1.0", "Accept": "application/octet-stream"},
        )
        with urllib.request.urlopen(apk_request, timeout=180) as resp:
            payload = resp.read()
        actual = hashlib.sha256(payload).hexdigest()
        if actual != app["sha256"]:
            fail(f"Public APK SHA-256 mismatch: {actual} != {app['sha256']}")
        if len(payload) != app["fileSize"]:
            fail(f"Public APK size mismatch: {len(payload)} != {app['fileSize']}")
        print("Public APK SHA-256 and size verified")
        return

    version, build = read_pubspec_version()
    api_url = read_production_api_url()
    print(f"Release: version={version} build={build} api={api_url}")

    aapt = find_tool("aapt2.exe")
    if not aapt:
        fail("aapt2.exe not found in Android SDK build-tools")

    # 1. Build production APK (debug signing identity preserved by existing buildType).
    r = run([
        "flutter", "build", "apk", "--release",
        "--target-platform", "android-arm64",
        "--obfuscate", "--split-debug-info=build/symbols",
        f"--dart-define=API_BASE_URL={api_url}/",
    ], cwd=MOBILE)
    if r.returncode != 0:
        fail("flutter build apk --release failed")

    apk = MOBILE / "build" / "app" / "outputs" / "flutter-apk" / "app-release.apk"
    if not apk.exists():
        fail("release APK not produced")

    # 2. Verify signature and 3. extract version/build/package.
    sig = verify_signature(apk)
    badging = aapt_dump(apk, aapt)
    m = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", badging)
    if not m:
        fail("could not read package metadata from APK")
    package, apk_code, apk_version = m.group(1), int(m.group(2)), m.group(3)
    if package != EXPECTED_PACKAGE:
        fail(f"unexpected package name: {package}")
    if apk_version != version or apk_code != build:
        fail(f"APK version {apk_version}+{apk_code} != pubspec {version}+{build}")
    if "CN=Android Debug" in sig:
        print("NOTE: APK is signed with the existing Android Debug identity (unchanged).")

    # 4. Compute hash/size and 5. publish to the website.
    digest = sha256_file(apk)
    size = apk.stat().st_size
    if size > 25 * 1024 * 1024:
        fail(f"APK {size} bytes exceeds Cloudflare Pages 25 MiB limit")
    PUBLIC_APK.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(apk, PUBLIC_APK)
    if sha256_file(PUBLIC_APK) != digest:
        fail("copied APK hash mismatch")

    # 6. Generate manifests with real values only.
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    manifest = {
        "releaseEnvironment": "production",
        "updatedAt": now,
        "apps": {
            APP_ID: {
                "available": True,
                "name": "JobCare Employee",
                "packageName": package,
                "version": apk_version,
                "versionCode": apk_code,
                "minimumVersionCode": 1,
                "apkUrl": f"{R2_PUBLIC_URL}/{APK_NAME}",
                "sha256": digest,
                "fileSize": size,
                "fileSizeMb": round(size / 1024 / 1024, 2),
                "minimumAndroidVersion": "Android 7.0 (API 24) or later",
                "targetAndroidVersion": "Android 14 (API 34)",
                "releaseNotes": (
                    "Voice job search in 7 Indian languages. "
                    "SMS OTP login, instant job alerts and in-app updates."
                ),
            }
        },
    }
    PUBLIC_MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    BACKEND_MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    if args.upload_r2:
        upload = run([
            "npx", "wrangler", "r2", "object", "put",
            f"{R2_BUCKET}/{APK_NAME}",
            "--file", str(PUBLIC_APK),
            "--content-type", "application/vnd.android.package-archive",
            "--cache-control", "public, max-age=3600",
            "--remote",
        ], cwd=WEB)
        if upload.returncode != 0:
            fail("R2 upload failed")
        print(f"Uploaded APK to R2: {R2_PUBLIC_URL}/{APK_NAME}")

    print(f"\nPublished APK: {PUBLIC_APK}")
    print(f"Manifest:      {PUBLIC_MANIFEST}")
    print(f"Backend copy:  {BACKEND_MANIFEST}")
    print(f"SHA-256:       {digest}")
    print(f"Size:          {size} bytes")
    print("\nNext: run `npm run pages:build` in frontend_web and deploy with wrangler,")
    print("then re-run with --verify-url to confirm the public hash.")


if __name__ == "__main__":
    main()
