@echo off
cd /d "%~dp0"
echo ============================================
echo   SmartHR - starting server (Node + SQLite)
echo ============================================
echo.
echo Keep this window OPEN while using the website.
echo.
node server\server.js
echo.
echo Server stopped. Press any key to close.
pause >nul