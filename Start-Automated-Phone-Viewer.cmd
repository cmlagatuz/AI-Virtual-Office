@echo off
setlocal
set OFFICE_N8N_AUTOMATION=1
set OFFICE_PHONE_VIEW=1
if /I "%~1"=="--prepare-only" (
  call "%~dp0Start-AI-Office.cmd" --prepare-only
) else (
  call "%~dp0Start-AI-Office.cmd"
)
exit /b %errorlevel%
