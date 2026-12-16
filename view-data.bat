@echo off
cd /d "%~dp0"
echo Reading database and building a readable page...
echo.
node server\view-data.js
if exist "server\data\data-view.html" (
  echo Opening the data page in your browser...
  start "" "server\data\data-view.html"
)
echo.
echo Press any key to close.
pause >nul