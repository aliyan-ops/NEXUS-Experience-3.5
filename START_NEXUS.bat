@echo off
cd /d "%~dp0"
title NEXUS EXPERIENCE 3.5 - LIVE AR
color 0B
echo.
echo ================================================
echo  NEXUS EXPERIENCE 3.5 - LIVE AR GAME EDITION
echo ================================================
echo URL: http://127.0.0.1:8900/
echo.
if not exist ".venv\Scripts\python.exe" (
 echo SETUP NEEDED: Run SETUP_FIRST.bat once.
 pause
 exit /b 1
)
".venv\Scripts\python.exe" launcher.py
echo.
echo If port 8900 is busy, close OLD NEXUS CMD window.
pause
