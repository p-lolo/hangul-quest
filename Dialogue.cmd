@echo off
cd /d "%~dp0"
node server/dialogue/start.ts
if errorlevel 1 pause
