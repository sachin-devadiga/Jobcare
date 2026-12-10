# JobCare

AI voice-first job platform for blue- and grey-collar workers in India. Workers search and apply for jobs using speech in their preferred Indian language; employers and admins manage jobs, applicants and analytics from a web dashboard.

This monorepo contains all three tiers plus deployment and release tooling:

| Directory | What it is | Stack |
|---|---|---|
| `backend/` | REST API, auth, jobs, applications, voice AI, notifications, payments | Django 5, DRF, PostgreSQL, Redis, Celery, Channels |
| `frontend_mobile/` | Employee app | Flutter, Riverpod, Go Router |
| `frontend_web/` | Employer & admin dashboard, public download page | Next.js 14, React, MUI |
| `deploy/` | Production services (nginx, Postgres, supervisor, Cloudflare helpers) | Docker / systemd / Cloudflare Pages |
| `docs/` | API, database, developer, deployment and release documentation | Markdown |
| `scripts/` | Seed, backup/restore and APK release tooling | Python / shell |

## Features

- **Voice-first employee app** — voice navigation and job search (Sarvam AI STT/TTS), multilingual support, voice resume, nearby jobs, application/interview tracking, and in-app APK auto-update.
- **Employer dashboard** — company profile, job posting, applicant pipeline, interviews, messaging, analytics and subscriptions; phone-number OTP login.
- **Admin tools** — users, employers, jobs, payments, categories, CMS and support via a themed Django admin.
- **Direct APK distribution** — the employee app is downloaded from `/download` and updated in-app; no Play Store dependency.

## Quick start

Prerequisites: Python 3.12, Node.js 18+, Flutter (stable), PostgreSQL and Redis. Docker Compose is optional but easiest for the backing services.

```bash
git clone https://github.com/sachin-devadiga/Jobcare.git
cd Jobcare/jobcare_voice

# Copy the example environment files and fill in your own values.
# Never commit real .env / .env.local / keystore files.
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend_mobile/.env.example frontend_mobile/.env
cp frontend_web/.env.local.example frontend_web/.env.local
```

### Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate   |   macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data          # optional demo data
python manage.py runserver          # http://localhost:8000
```

API docs are served by drf-spectacular; see `docs/API_DOCUMENTATION.md`.

### Web dashboard

```bash
cd frontend_web
npm ci
npm run dev                         # http://localhost:3000
```

`NEXT_PUBLIC_API_URL` must point at the backend API (default `http://localhost:8000/api/v1`). For a static Cloudflare Pages export use `npm run pages:build` / `npm run deploy`; see `deploy/cloudflare/DEPLOY.md`.

### Employee app

```bash
cd frontend_mobile
flutter pub get
flutter run
```

On the Android emulator the host PC is reachable at `10.0.2.2`, so pass `--dart-define=API_BASE_URL=http://10.0.2.2:8000/api/v1/`. By default the app uses the deployed backend from `lib/core/constants.dart`. Launch the bundled `start_emulator.bat` to enable the PC microphone in the emulator (required for voice input).

## Tests and code quality

```bash
# Backend (performance/load tests are opt-in: pytest -m load)
cd backend && pytest

# Employee app
cd frontend_mobile && flutter test && flutter analyze

# Web dashboard
cd frontend_web && npm test && npm run lint
```

Current suites: 417 backend tests (6 skipped, 8 load tests deselected), 102 Flutter tests and 53 web tests.

## Deployment and releases

- Backend: `render.yaml`, `docker-compose.yml`, `deploy/` and `docs/DEPLOYMENT_GUIDE.md`.
- Web: Cloudflare Pages project `jobcare-web` (`deploy/cloudflare/`).
- Employee APK: `scripts/release_apk.py` builds, signs, hashes and publishes the APK plus matching manifests; release reports are in `docs/release/` and `docs/reports/`.

See `docs/RELEASE_CHECKLIST.md` before shipping a release.
