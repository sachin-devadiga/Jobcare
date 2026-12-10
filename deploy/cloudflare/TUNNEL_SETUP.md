# JobCare API over Cloudflare Tunnel

The Django API runs on this Windows machine at `127.0.0.1:8001` and is exposed
through Cloudflare. The live web dashboard on Cloudflare Pages calls the tunnel
URL, so OTP (DiOTP/Brevo) and Sarvam voice endpoints work over HTTPS.

## Current setup (live)

- Stable API: `https://api.jobcare.co.in/api/v1` (DNS CNAME added and verified)
- Web dashboard: `https://jobcare.co.in/` (Cloudflare Pages, redeployed with the stable API URL)
- Named tunnel: `jobcare-api` (`602facf6-64ac-42d6-9759-9efdb3f21b98`), running and connected
- Health: `https://api.jobcare.co.in/api/health/` returns 200

## DNS record (already added)

In the Cloudflare dashboard for `jobcare.co.in`, the following record is in place:

| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `api` | `602facf6-64ac-42d6-9759-9efdb3f21b98.cfargotunnel.com` | Proxied (orange cloud) |

The tunnel `jobcare-api` (UUID above) is already created and its ingress is:

```
api.jobcare.co.in -> http://127.0.0.1:8001
catch-all          -> http_status:404
```

Once DNS resolves, switch `frontend_web/.env.local` to
`NEXT_PUBLIC_API_URL=https://api.jobcare.co.in/api/v1` and
`NEXT_PUBLIC_WS_URL=wss://api.jobcare.co.in`, then run:

```bash
cd frontend_web
npm run pages:build
npx wrangler pages deploy out --project-name jobcare-web --branch main
```

## Starting the tunnel after a reboot

```bash
cd frontend_web
npx wrangler tunnel run 602facf6-64ac-42d6-9759-9efdb3f21b98
```

Also start the backend if it is not running:

```bash
cd backend
python manage.py runserver 0.0.0.0:8001 --noreload
```

Keep both processes running. For a production deployment, move the backend and
Postgres/Redis onto a hosted server or Cloudflare Container and keep the tunnel
(or a Worker route) in front of it.

## APK distribution (Cloudflare R2)

The employee APK is hosted in the public R2 bucket `jobcare-apk`:

- Download: `https://pub-a4be3ec63c3c410d8fe00e2a71451479.r2.dev/jobcare-employee.apk`
- Manifest: `https://pub-a4be3ec63c3c410d8fe00e2a71451479.r2.dev/manifest.json`

Build and publish a new release with:

```bash
python scripts/release_apk.py --upload-r2
cd frontend_web && npm run pages:build && npx wrangler pages deploy out --project-name jobcare-web --branch main
```

The APK is built with `API_BASE_URL=https://api.jobcare.co.in/api/v1/`, so the
app's OTP/voice calls reach the tunnel-backed API.

## Note

The temporary quick tunnel used during setup has been stopped. Keep the named
tunnel and the Django server running; without them the website's login/voice
calls will fail. For a permanent deployment, move Django, Postgres and Redis to
a hosted server or Cloudflare Container and point the tunnel/Worker at it.
