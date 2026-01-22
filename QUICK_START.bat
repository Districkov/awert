@echo off
REM Quick start script for Telegram Clone

echo.
echo ============================================
echo  Telegram Clone - Quick Start
echo ============================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

echo Starting services...
echo.

REM Open terminal 1 for backend
echo.
echo [1] Starting Backend on http://localhost:3000
start "Backend - Telegram Clone" cmd /k "cd backend && npm start"

REM Wait for backend to start
timeout /t 3 /nobreak

REM Open terminal 2 for frontend
echo [2] Starting Frontend on http://localhost:5173
start "Frontend - Telegram Clone" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================
echo Services started:
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:5173
echo.
echo ============================================
echo.
echo Features available:
echo ✓ Chat messaging
echo ✓ File uploads (📎 button)
echo ✓ Media display (images, videos, audio)
echo ✓ User search
echo ✓ Chat search
echo ✓ User profile (ⓘ button)
echo.
echo Press any key to continue...
pause
