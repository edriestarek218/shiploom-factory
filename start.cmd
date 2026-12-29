@echo off
title ShipLoom
rem Starts the factory dashboard on this computer only. Agents stay paused until you resume them there.
rem To use the LangGraph worker, set its model first, for example:
rem   set FACTORY_MODEL=openai:gpt-5.2
cd /d "%~dp0test-project"
set FUSION_SKIP_ONBOARDING=1
call "%~dp0shiploom\node_modules\.bin\fn.cmd" dashboard --paused --port 4040
