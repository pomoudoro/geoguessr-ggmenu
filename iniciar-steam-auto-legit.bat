@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar-steam.ps1" -AutoLegit %*
exit /b %ERRORLEVEL%
