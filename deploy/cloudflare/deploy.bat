# Cloudflare deployment helpers (Windows CMD)

@echo off
setlocal

echo ============================================
echo  JobCare Voice - Cloudflare Pages Deploy
echo ============================================
echo.

cd /d "%~dp0..\..\frontend_web"

REM --- REQUIRED: set to your deployed Django backend URL ---
set NEXT_PUBLIC_API_URL=https://jobcare-backend.onrender.com/api/v1
set NEXT_PUBLIC_WS_URL=wss://jobcare-backend.onrender.com
set NEXT_PUBLIC_APP_URL=https://jobcare.co.in
set NEXT_PUBLIC_APP_NAME=JobCare Voice

echo Building static export (out/)...
call npm run pages:build
if errorlevel 1 (
  echo BUILD FAILED
  exit /b 1
)

echo Deploying to Cloudflare Pages project 'jobcare-web'...
call npx wrangler pages deploy out --project-name jobcare-web --branch main --commit-dirty=true
if errorlevel 1 (
  echo DEPLOY FAILED
  exit /b 1
)

echo.
echo Done. Site: https://jobcare-web.pages.dev
endlocal
