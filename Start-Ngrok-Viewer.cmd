@echo off
setlocal
cd /d "%~dp0"
node office\ngrok-local.mjs
if errorlevel 1 pause
