@echo off
 echo Checking new NEXUS version on port 8900...
powershell -NoProfile -Command "try { $r=Invoke-RestMethod -Uri 'http://127.0.0.1:8900/api/version' -TimeoutSec 3; Write-Host ('RUNNING VERSION: '+$r.version+' | ENGINE: '+$r.nebula) -ForegroundColor Green } catch { Write-Host 'NO NEXUS 3.0 server running on port 8900! Start START_NEXUS.bat' -ForegroundColor Red }"
echo.
pause
