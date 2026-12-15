@echo off
setlocal EnableExtensions

title Reece's Player — External Drive Setup

set "DRIVE_ROOT=%~dp0"
set "WIZARD_SCRIPT=%DRIVE_ROOT%setup-wizard.ps1"

if not exist "%WIZARD_SCRIPT%" (
  echo.
  echo [ERROR] Could not find setup-wizard.ps1 in:
  echo   "%DRIVE_ROOT%"
  echo.
  echo Make sure you extracted or copied the entire external-drive bundle folder.
  echo.
  pause
  exit /b 1
)

echo Launching Reece's Player Setup Wizard...
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%WIZARD_SCRIPT%" %*
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo Setup Wizard exited with code %EXIT_CODE%.
  pause
)

exit /b %EXIT_CODE%
