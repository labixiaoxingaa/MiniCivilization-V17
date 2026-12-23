@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if /I "%~1"=="--smoke" (
  "..\runtime\python.exe" -X utf8 "%~dp0G独立桌面.py" --smoke
  exit /b
)
start "" "..\runtime\pythonw.exe" -X utf8 "%~dp0G独立桌面.py"
