@echo off
cd /d "%~dp0"
title NEXUS 3.0 - One Time Setup
set "PYTHON_CMD="
py -3.11 --version >nul 2>nul && set "PYTHON_CMD=py -3.11"
if not defined PYTHON_CMD py -3.12 --version >nul 2>nul && set "PYTHON_CMD=py -3.12"
if not defined PYTHON_CMD (
 echo Please install Python 3.12 or 3.11 from python.org, with Add to PATH checked.
 pause
 exit /b 1
)
echo Selected: %PYTHON_CMD%
%PYTHON_CMD% -m venv .venv
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r doctor_strange\requirements.txt
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -c "import cv2, mediapipe, numpy; from mediapipe.tasks.python import vision; print('NEXUS model and camera libraries installed.')"
if errorlevel 1 goto fail
if not exist "doctor_strange\hand_landmarker.task" goto fail
echo.
echo Setup complete! Double-click START_NEXUS.bat.
pause
exit /b 0
:fail
echo.
echo Setup failed. Install Python 3.12 or 3.11 and check your internet connection.
pause
exit /b 1
