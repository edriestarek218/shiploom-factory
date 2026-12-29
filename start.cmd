@echo off
title ShipLoom
rem Starts ShipLoom on this computer only. Agents stay paused until you resume them in the dashboard.
rem   start.cmd C:\path\to\your\project     or drag your project's folder onto this file
rem To use the LangGraph worker, set its model first, for example:
rem   set FACTORY_MODEL=openai:gpt-5.2
set "PROJECT=%~1"
if not defined PROJECT set "PROJECT=%~dp0test-project"
if not exist "%PROJECT%\.git" (
  echo Not a Git project: "%PROJECT%"
  echo Drag your project's folder onto start.cmd, or run: start.cmd C:\path\to\your\project
  pause
  exit /b 1
)
cd /d "%PROJECT%"
set FUSION_SKIP_ONBOARDING=1
call "%~dp0shiploom\node_modules\.bin\fn.cmd" dashboard --paused --port 4040
