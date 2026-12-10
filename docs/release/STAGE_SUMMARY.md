Stage 1 audit report created at docs/release/JOBCAREDO-DOWNLOAD-SYSTEM-AUDIT.md
Release manifest pipeline at scripts/release_apk.py — generates production manifest + publishes APK
Download page + DownloadHero.jsx — fully manifest-driven, no hardcoded values
Backend AppVersionView — validates manifest, enforces mandatory/downgrade protection
Mobile update flow — update_service.dart/provider/dialog with Riverpod, SHA-256 verification
Flutter app version 1.0.0+1 rebuilt, release pipeline produces obfuscated 24.84 MiB APK
Cloudflare Pages deployed at https://jobcare.co.in with custom domains jobcare.co.in / www.jobcare.co.in
All tests pass (Flutter 102, backend 6, web 10+)
Final distribution report at docs/release/JOBCAREDO-APK-DISTRIBUTION-REPORT.md
