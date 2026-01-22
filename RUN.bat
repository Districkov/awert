@echo off
setlocal enabledelayedexpansion
chcp 1251 > nul

cls
color 0B
title Telegram Clone - Start Application

echo.
echo ========================================
echo   TELEGRAM CLONE - START
echo ========================================
echo.

REM Stop old processes
echo [CHECK] Stopping old processes...
taskkill /f /im node.exe >nul 2>&1
timeout /t 1 /nobreak > nul

REM Check and install Backend dependencies
echo [CHECK] Backend dependencies...
cd backend
if not exist "node_modules" (
    echo [INSTALL] Backend packages - please wait...
    call npm install
    if errorlevel 1 (
        color 0C
        echo [ERROR] Failed to install Backend
        pause
        exit /b 1
    )
)
call npm run prisma:generate >nul 2>&1
cd ..
echo [OK] Backend ready

REM Check and install Frontend dependencies
echo [CHECK] Frontend dependencies...
cd frontend
if not exist "node_modules" (
    echo [INSTALL] Frontend packages - please wait...
    call npm install
    if errorlevel 1 (
        color 0C
        echo [ERROR] Failed to install Frontend
        pause
        exit /b 1
    )
)
cd ..
echo [OK] Frontend ready

REM Start Backend
echo [START] Backend on port 3000...
set PORT=3000
set DATABASE_URL=file:./dev.db
start "Telegram Clone - Backend" cmd /k "cd /d %cd%\backend && set PORT=3000 && set DATABASE_URL=file:./dev.db && npm run dev"
timeout /t 3 /nobreak > nul

REM Start Frontend
echo [START] Frontend on port 5173...
start "Telegram Clone - Frontend" cmd /k "cd /d %cd%\frontend && npm run dev"
timeout /t 3 /nobreak > nul

cls
color 0A

echo.
echo ========================================
echo   APPLICATION STARTED SUCCESSFULLY
echo ========================================
echo.
echo [OPEN IN BROWSER]
echo   http://localhost:5173
echo.
echo [COMPONENTS]
echo   Frontend (React)  : http://localhost:5173
echo   Backend (Node.js) : http://localhost:3000
echo   Database (SQLite) : dev.db
echo.
echo ========================================
echo   Keep this window open
echo   Application is running...
echo ========================================
echo.

timeout /t 5 /nobreak > nul
