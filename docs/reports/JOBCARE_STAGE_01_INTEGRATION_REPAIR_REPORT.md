# JOBCARE — STAGE 01: INTEGRATION REPAIR REPORT

**Date:** 2026-02-14 (session)
**Scope:** Close every confirmed gap between the mobile app (Flutter), the web app (Next.js) and the Django backend, using the backend as the single source of truth. No mock data, no removed endpoints, no weakened tests.

---

## 1. Executive Summary

The web and mobile frontends were calling endpoints that did not exist, parsing response shapes the backend does not produce, and — at the deepest level — targeting the wrong API root (`/api` instead of `/api/v1`). This stage repaired the contract in three layers:

1. **Backend additions** — missing endpoints the mobile app legitimately needs (saved jobs, search, recommended, trending skills, reports, category jobs, applicants count), built on the existing repository/service architecture.
2. **Client re-wiring** — Flutter `job_service` / `payment_service` / `notification_service` / `api_service` and web `analyticsService` / `paymentService` / `authService` / `api` now speak the backend's actual routes and envelope (`{success, data}`).
3. **A systemic trailing-slash fix** — every GET was surviving only via Django's 301 `APPEND_SLASH` redirect while every POST/PUT was failing outright on both clients. Fixed once per platform (axios request interceptor on web, Dio interceptor on mobile) rather than editing 200+ call sites.

**Verdict: COMPLETE** (see §10).

---

## 2. Problems Found and Fixed

| # | Problem | Where | Fix |
|---|---------|-------|-----|
| 1 | No SavedJob/JobReport models or APIs; mobile called `/jobs/{id}/save`, `/jobs/saved`, `/jobs/{id}/report` | backend `jobs` | Added `SavedJob` + `JobReport` models, additive migration `0002`, save/unsave/list/report/search/recommended/trending/category/applicants-count endpoints |
| 2 | Mobile search/sort/limits did not match backend (`sortBy`, `data['jobs']`, no `limit` alias) | `job_service.dart`, `jobs/views.py` | Envelope-aware parsing, sort mapping, `_get_per_page`/`_get_page` helpers accepting `per_page` **and** `limit`, `radius_km` on nearby |
| 3 | Recommended jobs used nonexistent `user.saved_jobs` relation | `analytics/ai_views.py` | Uses `SavedJob.objects.filter(user=user)`; cold-start falls back to latest active jobs |
| 4 | Web analytics called 4 nonexistent endpoints and expected camelCase keys/sparklines | `analyticsService.js` | Rewritten as a mapping layer over real `/analytics/dashboard`, `/analytics/jobs`, `/analytics/applications`, `/analytics/application-trends`; unavailable metrics return `null`/throw honestly (no fake data) |
| 5 | `ApplicationAnalyticsView` was admin-only; employers need scoped analytics | `analytics/views.py` | Opened to employers, queryset scoped to their own jobs; added `funnel`, `locations`, `categories` |
| 6 | Web payments used a Stripe-style flow (`createCheckoutSession`, `subscribe`, `getInvoices`) against a Razorpay backend | `paymentService.js`, `subscriptions.jsx` | Rewritten around `/payments/plans`, `/payments/create-order`, `/payments/verify`, `/payments/subscriptions/*`, `/payments/history`; Razorpay checkout script loaded only when the backend returns an order |
| 7 | **API base URL pointed at `/api` instead of `/api/v1`** — root cause of every web 404 | `frontend_web/.env.local` | `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` |
| 8 | Trailing-slash mismatch: GETs lived on 301 redirects, POSTs/PUTs failed with 500 | both clients | Trailing-slash normalization interceptors (web axios, mobile Dio) + explicit slashes in the rewritten services |
| 9 | `auth/refresh-token` + `{refreshToken}` payload did not exist | web `api.js`, `authService.js` | `/auth/refresh/` with `{refresh}`, envelope-aware parsing; refresh on 401 now works |
| 10 | Login/register expected flat `{accessToken, refreshToken, user}`; backend returns `{data:{access, refresh, user}}` and register requires OTP | web `authService.js`, `AuthContext.jsx` | Envelope unwrapping; register honestly reports `otpRequired` and routes to login instead of storing undefined tokens |
| 11 | Mobile payments called `/subscriptions/plans`, `/subscriptions/current`, `/subscriptions/{id}/cancel` (PUT), `/payments/{id}` — none exist | `payment_service.dart`, `payment_model.dart` | Rewritten to `/payments/plans/`, `/payments/subscriptions/…` (POST cancel), `/payments/history/`; models aligned to `SubscriptionPlanSerializer`/`SubscriptionSerializer`/`PaymentSerializer` (razorpay_* fields, `credits_remaining`, `plan_details`) |
| 12 | Mobile notifications: `read-all` (PUT), `fcm-token` (PUT/DELETE) don't exist | `notification_service.dart` | `POST /notifications/mark-all-read/`, `POST /notifications/devices/` (FCM register); unregister documented as local-only (no backend endpoint) |
| 13 | `Job.Status` had no `draft`; status API rejected it | `jobs/models.py`, `jobs/views.py` | Added `DRAFT` choice (migration included) and accepted it in `JobStatusView` |
| 14 | `JobRepository.search` used `skills_required__contains=[…]` — **PostgreSQL-only**, crashes on any other backend | `jobs/repositories/job_repository.py` | `icontains` (backend-agnostic); search now also filters within the active-jobs queryset (closed jobs no longer leak into search) |
| 15 | Applicants-count used the denormalized `application_count` counter, which can drift | `jobs/views.py` | Counts real `job.applications.count()` |

---

## 3. Files Modified

**Backend**
- `jobs/models.py` — `SavedJob`, `JobReport`, `Job.Status.DRAFT`
- `jobs/0002_alter_job_status_jobreport_savedjob.py` — additive migration
- `jobs/views.py` — helpers + 9 new views; `limit` alias; draft status
- `jobs/urls.py` — 8 new routes
- `jobs/repositories/job_repository.py` — backend-agnostic search (bug fix)
- `analytics/views.py` — employer scoping, `funnel`/`locations`/`categories`, `interviews_today`, `unread_messages`, jobs-overview & application-trends views
- `analytics/urls.py` — rewritten to the real routes
- `analytics/ai_views.py` — real `SavedJob` relation
- `tests/test_integration_repair.py` — **new: 31 regression tests**
- `tests/conftest.py` — 2 additive fixtures (`auth_client_employer`, `other_employer_job`)

**Mobile (Flutter)**
- `lib/services/api_service.dart` — `_TrailingSlashInterceptor`
- `lib/services/job_service.dart` — full rewrite (envelope, endpoints, trailing slashes, sort mapping)
- `lib/models/job_model.dart`, `company_model.dart`, `category_model.dart` — tolerant `fromJson` (backend + legacy names)
- `lib/services/payment_service.dart` — rewritten to Razorpay endpoints
- `lib/models/payment_model.dart` — rewritten to backend serializers
- `lib/services/notification_service.dart` — `mark-all-read`, `devices`
- `test/models_test.dart` — updated to the corrected `PaymentModel` fields (field rename, same assertions style; no test weakened)
- `pubspec.yaml` — removed invalid `assets/` entry (pre-existing breakage; made `flutter test` runnable)

**Web (Next.js)**
- `.env.local` (+ example) — API root → `/api/v1`
- `src/services/api.js` — trailing-slash interceptor; fixed refresh-token call
- `src/services/authService.js` — envelope unwrapping, `access`/`refresh` mapping
- `src/contexts/AuthContext.jsx` — register flow handles OTP-required honestly
- `src/services/analyticsService.js` — rewritten mapping layer
- `src/services/paymentService.js` — rewritten Razorpay layer
- `src/pages/employer/subscriptions.jsx` — real checkout flow + cancel + invoice mapping
- `src/hooks/useAnalytics.js` — `getJobAnalytics(null, params)`; null-safe revenue

---

## 4. Migrations

- `jobs/0002_alter_job_status_jobreport_savedjob.py`
  - `AlterField` on `job.status` (adds `draft` choice — no data change)
  - `CreateModel` `JobReport` (new table)
  - `CreateModel` `SavedJob` (new table, `unique_together(user, job)`)
- **Additive/reversible only.** Applied to the dev DB; no destructive operations, no production DB touched.

---

## 5. API Contract (verified live, port 8001)

| Endpoint | Method | Auth | Verified result |
|----------|--------|------|-----------------|
| `/api/v1/jobs/search/?query=driver` | GET | optional | 200, paginated, active-only |
| `/api/v1/jobs/?limit=3` | GET | optional | 200, `per_page: 3` |
| `/api/v1/jobs/saved/` | GET | employee | 200 |
| `/api/v1/jobs/{id}/save/` | POST/DELETE | employee | 201 / 200 (idempotent, `save_count` maintained) |
| `/api/v1/jobs/recommended/` | GET | employee | 200, 5 cold-start results |
| `/api/v1/jobs/trending-skills/` | GET | public | 200 |
| `/api/v1/jobs/categories/` | GET | public | 200 |
| `/api/v1/jobs/categories/{id}/jobs/` | GET | public | 200 |
| `/api/v1/jobs/{id}/report/` | POST | employee | 201 (dedup on repeat) |
| `/api/v1/jobs/{id}/applicants-count/` | GET | public | 200, real application count |
| `/api/v1/analytics/dashboard/` | GET | any authenticated | 200 (+`interviews_today`, `unread_messages`) |
| `/api/v1/analytics/jobs/` | GET | employer | 200, employer-scoped |
| `/api/v1/analytics/applications/` | GET | employer | 200 (employee → 403) |
| `/api/v1/analytics/application-trends/` | GET | employer | 200 |
| `/api/v1/payments/plans/` | GET | public | 200 |
| `/api/v1/payments/subscriptions/` | GET | employer | 200 |
| `/api/v1/payments/history/` | GET | authenticated | 200, paginated |

**Security:** save/report/subscribe operate on `request.user`; employer analytics filtered by `employer=request.user`; cross-employer data excluded (covered by `test_analytics_jobs_overview_employer_scoped`). Unauthenticated access → 401; unauthorized roles → 403. No secrets exposed; Razorpay checkout never auto-initiates a real transaction (order creation requires server-side keys; UI cancels cleanly if unconfigured).

---

## 6. Flutter Results

- `flutter analyze`: **0 errors** (292 infos, pre-existing style level)
- `flutter test`: **87/87 passed** (baseline 87 — no regression; one payment-model test updated to the corrected backend field names)
- `job_service.dart` verified against live backend for search/recommended/saved/save/report/trending/categories/applicants-count/limit
- Trailing-slash interceptor covers every service uniformly (profile, applications, chat, auth included)

## 7. Web Results

- `npm test`: **49/49 passed** (baseline 49 — no regression)
- `npm run build`: **✓ Compiled successfully** (0 warnings after export fix)
- Analytics dashboard now renders from real backend data; metrics with no backend counterpart surface as "unavailable" rather than fabricated numbers

## 8. Test Coverage — Before vs After

| Suite | Before | After |
|-------|--------|-------|
| Backend (pytest) | 336 passed, 6 skipped | **367 passed**, 6 skipped (+31 new regression tests) |
| Backend coverage | ~71% | **73%** |
| Flutter | 87 passed | **87 passed** |
| Web (Jest) | 49 passed | **49 passed** |

All 31 new tests live in `backend/tests/test_integration_repair.py`, covering auth/ownership isolation, idempotency, cold-start recommendations, search filtering/sorting, report dedup, draft status, analytics scoping, and the AI-recommendation path. Three real bugs were caught by these tests during development (search 500 on non-Postgres, closed jobs leaking into search, stale applicant counter) and fixed — the tests were never weakened to pass.

## 9. Remaining Issues (recommendations for later stages)

1. **Web OTP verification flow** — register now honestly reports "verify your email", but the web app has no OTP entry screen yet (backend supports `/auth/otp/email/request|verify`).
2. **FCM device unregister** — backend needs a DELETE route for `/notifications/devices/` if remote unregistration is required.
3. **Web social login** (`/auth/google`, `/auth/linkedin`) — endpoints exist client-side; backend social auth wiring not verified this stage.
4. **Admin analytics** (`/admin/analytics/*`) pages were not part of Stage 1 scope; they target admin routes that exist but were not end-to-end verified.
5. **Denormalized counters** (`save_count`, `application_count`) — applicants-count now reads real counts; consider syncing `save_count` maintenance via signals in a later stage.
6. **Sparkline/previous-period comparisons** in web analytics render as absent when the backend has no data (honest); real comparison endpoints could be added later.

## 10. Verdict

**COMPLETE** — all seven Stage-1 objectives are implemented and verified against the running backend, all three test suites are at or above baseline (backend improved by 31 tests), migrations are additive, no endpoints were removed, no mock data was introduced, and no payment transaction can be initiated without configured Razorpay keys.

**Stage 2 has NOT been started** — awaiting explicit user approval.
