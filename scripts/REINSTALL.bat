@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

echo.
echo [⚠] ПОЛНАЯ ПЕРЕУСТАНОВКА ПРОЕКТА
echo.
echo Это удалит все установленные пакеты и пересоздаст их
set /p confirm="Вы уверены? (y/n): "
if /i not "%confirm%"=="y" (
    echo Отменено.
    exit /b 0
)

echo.
echo [⟳] Остановка сервисов...
taskkill /f /im node.exe >nul 2>&1
cd ..
docker-compose down -v >nul 2>&1
cd scripts
timeout /t 2 /nobreak > nul
echo [✓] Остановлено

echo [⟳] Удаление зависимостей...
if exist "..\backend\node_modules" rmdir /s /q "..\backend\node_modules" >nul 2>&1
if exist "..\frontend\node_modules" rmdir /s /q "..\frontend\node_modules" >nul 2>&1
echo [✓] Удалено

echo [⟳] Переустановка Backend...
cd ..\backend
call npm install >nul 2>&1
call npm run prisma:generate >nul 2>&1
cd ..\scripts
echo [✓] Backend переустановлен

echo [⟳] Переустановка Frontend...
cd ..\frontend
call npm install >nul 2>&1
cd ..\scripts
echo [✓] Frontend переустановлен

echo [⟳] Запуск БД...
cd ..
docker-compose up -d >nul 2>&1
timeout /t 3 /nobreak > nul
cd scripts
echo [✓] БД запущена

echo.
echo [✓] Переустановка завершена!
echo.
pause
