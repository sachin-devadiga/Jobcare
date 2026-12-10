# JobCareDo — Direct APK Download System: Project Audit

**Audit date:** 2026-12-09
**Repository root:** `C:\Users\sachi\Music\prakash sir\JOBCARE\jobcare_voice`
**Method:** read-only inspection (file listings, targeted search, file reads) plus binary verification of the published APK with `aapt2` and `apksigner`. No files were created or modified during the audit. Secret values are intentionally not reproduced — only variable names and whether they are set.

---

## 0. Naming note (important)

The brief refers to **JobCareDo**. The audited repository consistently identifies the product as **JobCare Voice**:

- Flutter package name: `com.jobcare.voice` (AndroidManifest.xml, MainActivity.kt, build.gradle.kts)
- Flutter app name: `jobcare_voice` (pubspec.yaml), display label `JobCare`
- Web package name: `jobcare-employer-dashboard` (package.json)
- Django API title: `JobCare API` (SPECTACULAR_SETTINGS)
- Domain: `jobcare.co.in`

Per the strict rules ("do not invent package names"), all implementation uses the **actual** identifiers above. "JobCareDo" is treated as the project/branding name in the brief, not as a new package name.

---

## 1. Website framework and frontend architecture

| Item | Finding |
|---|---|
| Framework | Next.js **14.2.5** (exact pin), React 18.3.1 |
| Router | **Pages Router** (`src/pages/*.jsx`); no `src/app/` directory |
| UI | MUI 5.16.6 + Emotion, `react-hook-form`, `yup`, `axios` |
| Build | `output: 'export'` → static export into `frontend_web/out/`; `images.unoptimized: true`; `trailingSlash: true` |
| PWA | `next-pwa ^5.6.0` installed but intentionally disabled in production config |
| Scripts | `dev`, `build`, `start`, `lint`, `test`, `pages:build`, `pages:preview`, `deploy`, `deploy:production` |
| Config | `frontend_web/wrangler.toml` — `name = "jobcare-web"`, `pages_build_output_dir = "out"`, `compatibility_date = 2026-12-09` |
| Auth | `AuthContext` (JWT in cookies + localStorage), `AdminAuthContext`, `ThemeContext`, `NotificationContext` |

**Existing download UI:** `src/pages/download.jsx`, `src/components/landing/DownloadHero.jsx`, plus links from `LandingHeader.jsx` and `LandingHero.jsx`. The APK is currently referenced through a hardcoded constant `APK_URL = '/downloads/jobcare-employee.apk'` and hardcoded text ("Version 1.0", "26 MB").

**Web manifest:** `frontend_web/public/manifest.json` is a **PWA web app manifest** (name `JobCare - Employer Dashboard`, icons, theme `#13294B`) — it is **not** an APK release manifest. A separate `/downloads/manifest.json` is required.

---

## 2. Backend framework and API architecture

| Item | Finding |
|---|---|
| Framework | Django 5.x (`Django>=5.0,<5.1`), DRF 3.15, SimpleJWT, drf-spectacular |
| Entrypoint | `backend/config/urls.py`; API under `/api/v1/`; health at `/api/health/` |
| Namespaces under `/api/v1/` | `auth/`, `users/`, `employers/`, `companies/`, `jobs/`, `applications/`, `notifications/`, `chat/`, `voice/`, `payments/`, `analytics/`, `intake/`, `system/` |
| DB | PostgreSQL via `dj_database_url`; SQLite in-memory for tests |
| Cache | LocMem in DEBUG; DatabaseCache otherwise; Channels via Redis |
| Static/Media | WhiteNoise static; **media is local filesystem only** (`MEDIA_ROOT`), no S3/R2 backend configured |
| Auth | JWT Bearer (24 h access / 30 d refresh, rotation + blacklist); OTP via DiOTP SMS / email |
| DRF versioning | `NamespaceVersioning`, default `v1` |

**Existing version endpoint:** `/api/v1/system/version/?platform=android` → `backend/system/views.py::AppVersionView` (AllowAny). It returns a hard-coded `LATEST_VERSION` dict and supports an optional `settings.MOBILE_APP_VERSION` override hook — but **that setting does not exist**.

**Critical defect:** the endpoint advertises `version: "1.0.1"`, `version_code: 2` while the actually published APK is `1.0.0` / `versionCode 1`. This is a fabricated version and must be corrected before publication.

---

## 3. Mobile application framework

| Item | Finding |
|---|---|
| Framework | Flutter (Dart SDK `>=3.0.0 <4.0.0`), CI uses Flutter `3.22.x` stable |
| Package | `jobcare_voice`, display label `JobCare` |
| **Android package/applicationId** | **`com.jobcare.voice`** |
| Version | `pubspec.yaml`: `1.0.0+1` → versionName `1.0.0`, versionCode `1` |
| Android config | `android/app/build.gradle.kts`: `namespace`/`applicationId = "com.jobcare.voice"`, `minSdk = flutter.minSdkVersion` (21 via launcher icon config), `targetSdk = 34`, `compileSdk = flutter.compileSdkVersion` |
| Release signing | `release { signingConfig = signingConfigs.getByName("debug") }` — **release builds are debug-signed** |
| Keystore | **No** `android/key.properties` and **no** `.jks`/`.keystore` file; only `key.properties.example` (placeholder values) |
| Firebase | `google-services.json` present; Crashlytics + FCM wired |
| Update code | `lib/services/update_service.dart`, `lib/providers/update_provider.dart`, `lib/widgets/update_dialog.dart`, wired in `lib/main.dart` via `updateNotifierProvider` on app start |

**Existing update behavior:** checks `/api/v1/system/version/`, compares `versionCode > currentVersionCode`, shows an in-app dialog with release notes, download progress, and an Install button via `open_file`. No APK checksum verification is implemented.

---

## 4. APK / AAB build artifacts and binary verification

### Inventoried artifacts (exact hashes)

| Path (relative) | Bytes | SHA-256 |
|---|---:|---|
| `frontend_mobile/build/app/outputs/flutter-apk/app-release.apk` | 26,045,031 | `e1849a0fb3597b70d89608fb78f5f0a8a5fbc998f379eb9cb81feb7040634d6d` |
| `frontend_mobile/build/app/outputs/apk/release/app-release.apk` | 26,045,031 | `e1849a0fb3597b70d89608fb78f5f0a8a5fbc998f379eb9cb81feb7040634d6d` |
| `frontend_web/public/downloads/jobcare-employee.apk` | 26,045,031 | `e1849a0fb3597b70d89608fb78f5f0a8a5fbc998f379eb9cb81feb7040634d6d` |
| `frontend_web/out/downloads/jobcare-employee.apk` | 26,045,031 | `e1849a0fb3597b70d89608fb78f5f0a8a5fbc998f379eb9cb81feb7040634d6d` |
| `frontend_mobile/build/app/outputs/flutter-apk/app-debug.apk` | 192,530,001 | `40f0f81d8b2e1eba5a16799116a305e3e8242109f48a620e10bd4450cb9bd451` |
| `frontend_mobile/build.stale_.../app-debug.apk` (×2) | 165,740,022 | `f0b317397fab4f32d4548933887f91804b3293dd453744be604da546bc9c9ee4` |

The web-hosted APK is byte-identical to the release build. **No `.aab` exists locally.**

### Binary verification of the published APK

`aapt2 dump badging`:
- `package: name='com.jobcare.voice' versionCode='1' versionName='1.0.0'`
- `targetSdkVersion: 34`, `platformBuildVersionCode: 36`
- `application-label: 'JobCare'`
- Permissions include INTERNET, location, camera, record audio, notifications, etc.

`apksigner verify --print-certs --verbose` (using the JDK bundled with Android Studio at `C:\Program Files\Android\Android Studio\jbr`):
- `Verifies` — RC 0
- v1 (JAR signing): **false**
- v2 (APK Signature Scheme v2): **true**
- v3 / v3.1 / v4: false
- Number of signers: 1
- Signer certificate DN: **`C=US, O=Android, CN=Android Debug`**
- Certificate SHA-256: `2a4969529962caddd416db58e80bdaa1a9da260793480a267a473d58fbd09bbc`

**Security finding:** the production download uses the **Android debug signing certificate**. It is technically valid and installable, but not a production release identity. Per the strict rule "never replace the signing identity of an already distributed application", this audit does **not** create or substitute a keystore. Owner decision is required before changing it.

---

## 5. Hosting, storage and deployment

| Item | Finding |
|---|---|
| Website hosting | **Cloudflare Pages** (Workers platform), project `jobcare-web`, live at `https://jobcare-web.pages.dev` and custom domain `https://jobcare.co.in` / `www.jobcare.co.in` |
| APK delivery | Static asset in Cloudflare Pages: `https://jobcare.co.in/downloads/jobcare-employee.apk` — HTTPS, CDN, range requests supported by Cloudflare |
| Size limit | Pages rejects files > 25 MiB; the 24.84 MiB APK deploys successfully after obfuscated release build |
| Backend intended hosting | Render (`render.yaml`: web service + Celery + Celery Beat + Postgres + Redis) — **not yet deployed**; `https://jobcare-backend.onrender.com` currently returns 404 |
| Alternative deployment | Docker Compose + nginx + certbot (self-hosted VPS path in `.github/workflows/deploy.yml`) |
| Cloud object storage | `boto3`/`django-storages` declared but **not configured**; AWS env vars are placeholders only; **no R2 configuration, no bucket, no presigned URLs** |
| CI | 5 GitHub workflows; `flutter_build.yml` builds APK/AAB and creates GitHub Releases; no workflow publishes APK to the website or a manifest |

**Conclusion:** the existing suitable storage provider is Cloudflare Pages static assets. No new cloud storage service is required; the APK is already delivered over HTTPS with CDN range support.

---

## 6. Authentication and authorization

- JWT via SimpleJWT; `AuthProvider` for employer web; `AdminAuthContext` for admin SPA; `AdminAuthProvider` wraps the app.
- Django admin at `/admin/` with jazzmin.
- Rate limiting, SQL-injection pattern detection, request-size limit, security headers in middleware.
- **Unrelated pre-existing gaps noted (not to be modified under the strict rules):** no `/api/v1/admin/*` backend endpoints exist for `adminService.js`, and the shared axios client attaches `accessToken` rather than `adminAccessToken` for admin calls. These are out of scope for the APK distribution work.

---

## 7. Existing environment configuration (variable names only)

- Root `.env.example`: Django/DB/Redis/JWT/email/payment/AI/FCM/maps/CORS/Sentry + **AWS placeholders** (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_REGION_NAME`, `AWS_S3_CUSTOM_DOMAIN`). No `R2_*`.
- `backend/.env`: real local values for Django/DB/Redis/AI/DiOTP/email; **no AWS/S3/R2 variables set**.
- `frontend_web/.env.local`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_URL`, etc.
- `frontend_mobile/.env`: `API_BASE_URL`, Firebase/Sarvam/Google/Razorpay IDs; Dart code reads only `API_BASE_URL` via `String.fromEnvironment`.
- `.gitignore` excludes `.env*`, `*.apk`, `*.aab`, `*.jks`, `*.keystore`, `android/key.properties`, `out/`, `.next/`.

---

## 8. Does a working Android application exist?

**Yes.** Evidence:
- Full Flutter project with Android Gradle config, Firebase, and 96 passing unit tests.
- Signed, installable APK (`apksigner verify` RC 0, v2 scheme).
- Physical-device install and runtime logs exist from earlier sessions.

Therefore an APK download system is meaningful. It is **not** blocked by a missing app.

---

## 9. Blocking gaps for a *production* distribution system

1. **Fake version metadata** — server says 1.0.1/code 2; real APK is 1.0.0/code 1. Must be corrected.
2. **Debug signing identity** — production download is debug-signed; no release keystore exists. Needs owner decision; do not invent/fabricate a keystore.
3. **No release manifest** — no trustworthy `/downloads/manifest.json` with real SHA-256/size.
4. **Download page hardcodes** URL/version/size instead of loading the manifest.
5. **No checksum verification** in the app's OTA flow.
6. **No repeatable release script** that builds → hashes → publishes APK + manifest → verifies public URL.
7. **Backend not deployed** — version endpoint only works locally until Render/other host is live.

---

## 10. Audit verdict

**Application exists: YES.** **Infrastructure needed: already present (Cloudflare Pages static assets).** **Production-readiness: PARTIAL — blocked on real version metadata, release manifest, manifest-driven download page, and an owner decision about the debug signing identity.**

Next stages will implement everything that does not require inventing credentials or replacing an already-distributed signing identity, and will clearly report the signing limitation.
