@echo off
setlocal
cd /d "%~dp0"
if /I "%~1"=="--smoke" (
  "%~dp0runtime\python.exe" "%~dp0LaunchDesktop.pyw" --smoke
  exit /b
)
start "" "%~dp0runtime\pythonw.exe" "%~dp0LaunchDesktop.pyw"
