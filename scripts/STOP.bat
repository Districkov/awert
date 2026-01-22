@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

echo.
echo [✓] Остановка всех сервисов...
echo.

REM Остановка Node.js процессов
echo [⟳] Остановка Node.js...
taskkill /f /im node.exe >nul 2>&1
timeout /t 1 /nobreak > nul
echo [✓] Node.js остановлен

REM Остановка Docker контейнеров
echo [⟳] Остановка Docker...
cd ..
docker-compose down >nul 2>&1
cd scripts
timeout /t 1 /nobreak > nul
echo [✓] Docker остановлен

echo.
echo [✓] Все сервисы остановлены!
echo.
pause
