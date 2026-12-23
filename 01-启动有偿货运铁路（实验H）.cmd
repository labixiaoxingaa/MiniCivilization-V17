@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if /I "%~1"=="--smoke" (
  "%~dp0runtime\python.exe" -X utf8 "%~dp0系统审计-20261222\H独立桌面.py" --smoke
  exit /b
)
start "" "%~dp0runtime\pythonw.exe" -X utf8 "%~dp0系统审计-20261222\H独立桌面.py"
