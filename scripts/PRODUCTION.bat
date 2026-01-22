@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

echo.
echo [⟳] Production сборка...
echo.

cd ..\backend
echo [⟳] Сборка Backend...
call npm run build
if errorlevel 1 (
    echo [✗] Ошибка при сборке Backend!
    pause
    exit /b 1
)
cd ..\scripts

cd ..\frontend
echo [⟳] Сборка Frontend...
call npm run build
if errorlevel 1 (
    echo [✗] Ошибка при сборке Frontend!
    pause
    exit /b 1
)
cd ..\scripts

cd ..
echo [⟳] Запуск БД...
docker-compose up -d >nul 2>&1
timeout /t 3 /nobreak > nul

echo [⟳] Запуск Backend в Production...
cd backend
start "Backend - Production" cmd /k "npm run start"
cd ..

echo.
echo [✓] Production сборка завершена!
echo.
pause
