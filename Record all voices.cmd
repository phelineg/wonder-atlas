@echo off
setlocal
title Wonder Atlas - Record all voices
cd /d "%~dp0" || goto problem
echo Opening Wonder Atlas. No credits are spent until you select Record voices.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -STA -File "%~dp0tools\RecordVoices.ps1" %*
if errorlevel 1 goto problem
exit /b 0

:problem
echo.
echo The recorder could not start. The error appears above.
echo Press Enter to close this window.
set /p "dismiss="
exit /b 1
