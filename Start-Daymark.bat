@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 from https://nodejs.org and try again. & pause & exit /b 1)
node portable.mjs || (pause & exit /b 1)
echo Open http://127.0.0.1:4173 in Chrome. Keep this window open while using Daymark.
node preview.mjs
pause
