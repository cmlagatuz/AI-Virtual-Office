@echo off
setlocal
cd /d "%~dp0office"
if errorlevel 1 goto failed
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org/ then try again.
  goto failed
)
if /I "%~1"=="--prepare-only" (
  node prepare-local.mjs --install
  if errorlevel 1 goto failed
  exit /b 0
)
echo.
echo Open http://localhost:5173 in your browser after the server starts.
echo Your Docker and n8n installations will be detected automatically.
echo Keep this window open while using the office.
node prepare-local.mjs --start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Startup failed. Read the error above.
if /I "%~1"=="--prepare-only" exit /b 1
pause
exit /b 1
