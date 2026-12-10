# JobCare Voice — Cloudflare Deployment

## Architecture

| Component | Platform | Notes |
|-----------|----------|-------|
| **Web dashboard** (Next.js, static export) | **Cloudflare Pages** (Wrangler) | Deployed at `https://jobcare-web.pages.dev` |
| **Backend API** (Django + Postgres + Redis + Celery + Channels) | **Render** (`render.yaml`) — or any Node-less host | Cloudflare Workers cannot run Django/WebSockets/Postgres |
| **Mobile app** (Flutter) | Play Store / APK | Uses `API_BASE_URL=https://<backend>/api/v1/` |

The frontend is a pure client-side dashboard: every request goes directly to the
backend over HTTPS using the build-time variable `NEXT_PUBLIC_API_URL`.

---

## 1. Cloudflare account

Log in with your own account before deploying:

```bash
npx wrangler login
npx wrangler whoami
```

## 2. Build & Deploy (from `frontend_web/`)

```bash
# Production env (baked into the static bundle at build time)
set NEXT_PUBLIC_API_URL=https://YOUR-BACKEND.onrender.com/api/v1
set NEXT_PUBLIC_WS_URL=wss://YOUR-BACKEND.onrender.com
set NEXT_PUBLIC_APP_URL=https://jobcare-web.pages.dev

npm run deploy
# equivalent: npm run pages:build && npx wrangler pages deploy out --project-name jobcare-web --branch main
```

Notes:
- `next.config.js` uses `output: 'export'` — 30 pages prerendered to `out/`.
- `wrangler.toml` sets `pages_build_output_dir = "out"`.
- `next-pwa` is intentionally not used in production (Cloudflare caches assets).
- The Pages project `jobcare-web` already exists, so no `--force` needed.

## 3. Required environment variables

Set these in the Cloudflare Dashboard (Workers & Pages → jobcare-web → Settings →
Environment variables) for **both Production and Preview**, if you switch to a
server-side adapter later. For the current static export they are **build-time**
variables, so pass them in the shell before `npm run deploy` (or in GitHub Actions).

| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | `https://jobcare-backend.onrender.com/api/v1` | Backend API base URL |
| `NEXT_PUBLIC_WS_URL` | `wss://jobcare-backend.onrender.com` | Chat WebSocket |
| `NEXT_PUBLIC_APP_URL` | `https://jobcare-web.pages.dev` | Self URL |
| `NEXT_PUBLIC_APP_NAME` | `JobCare Voice` | Branding |

## 4. Backend configuration (Render / your host)

The deployed frontend origin must be allowed by the backend:

```
CORS_ALLOWED_ORIGINS=https://jobcare-web.pages.dev,https://YOUR_CUSTOM_DOMAIN
ALLOWED_HOSTS=jobcare-backend.onrender.com,jobcare-web.pages.dev
AUTH_OTP_PROVIDER=diotp
DIOTP_API_KEY=<from .env>
```

A default allowing all deployment domains is already in
`backend/config/settings.py` (override via `CORS_ALLOWED_ORIGINS` env):
`https://jobcare-web.pages.dev`, `https://jobcare.co.in`, `https://www.jobcare.co.in`.

## 5. Custom domain (optional)

```bash
npx wrangler pages domain add jobcare.yourdomain.com --project-name jobcare-web
```

Then add `https://jobcare.yourdomain.com` to `CORS_ALLOWED_ORIGINS` and rebuild
the frontend with `NEXT_PUBLIC_APP_URL=https://jobcare.yourdomain.com`.

## 6. Deploying the backend

The Django backend is already described in `render.yaml` (web + celery + beat +
Postgres + Redis). Deploy it on Render, then set `NEXT_PUBLIC_API_URL` to that
service's URL and redeploy the frontend.

## 7. Smoke test after deployment

```bash
curl -I https://jobcare-web.pages.dev/auth/login
curl https://YOUR-BACKEND/api/health/
```

Then open the site, sign in with phone OTP, and check the employer dashboard.
