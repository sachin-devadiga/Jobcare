@echo off
cd "C:\Users\sachi\Music\prakash sir\JOBCARE\jobcare_voice\frontend_mobile"
call flutter run -d 00327767R002586 --dart-define=API_BASE_URL=http://localhost:8001/api/v1/ 2>&1 | findstr /i "CategoryChip\|overflow\|impeller\|error\|A069P" > "%TEMP%\flutter_check.txt"
echo.
echo Check %TEMP%\flutter_check.txt for results
timeout /t 5 >nul
