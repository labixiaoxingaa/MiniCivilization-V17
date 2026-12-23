@echo off
setlocal
cd /d "%~dp0"
if /I "%~1"=="--smoke" goto test
start "" "%~dp0runtime\pythonw.exe" -B -X utf8 "%~dp0Evolution\launch.py"
exit /b
:test
"%~dp0runtime\python.exe" -B -X utf8 "%~dp0Evolution\launch.py" --smoke
exit /b %ERRORLEVEL%
