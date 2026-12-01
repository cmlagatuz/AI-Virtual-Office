@echo off
setlocal
cd /d "%~dp0office"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org/ then try again.
  pause
  exit /b 1
)
node -e "const [m,n]=process.versions.node.split('.').map(Number);if(m<22||(m===22&&n<12))process.exit(1)"
if errorlevel 1 (
  echo A supported Node.js version is required. Use Node.js 24 LTS.
  pause
  exit /b 1
)
node prepare-local.mjs
if errorlevel 1 goto failed
if not exist node_modules\fastify\package.json (
  echo Installing AI Virtual Office dependencies only...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto failed
)
echo.
echo Open http://localhost:5173 in your browser after the server starts.
echo Your Docker and n8n installations will be detected automatically.
echo Keep this window open while using the office.
call npm run dev
if errorlevel 1 goto failed
exit /b 0
:failed
echo Startup failed. Read the error above.
pause
exit /b 1
