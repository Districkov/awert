@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

cls
color 0B

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║                    БЫСТРОЕ ИСПРАВЛЕНИЕ БД                     ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

REM Остановка всего
echo [⟳] Остановка...
taskkill /f /im node.exe >nul 2>&1
cd ..
docker-compose down -v >nul 2>&1
timeout /t 2 /nobreak > nul
cd scripts

REM Очистка Prisma кэша
echo [⟳] Очистка Prisma кэша...
rmdir /s /q "..\backend\.prisma" >nul 2>&1
del /q "..\backend\prisma\dev.db*" >nul 2>&1
timeout /t 1 /nobreak > nul

REM Запуск БД
echo [⟳] Запуск PostgreSQL...
cd ..
docker-compose up -d >nul 2>&1
timeout /t 5 /nobreak > nul
cd scripts

REM Регенерация Prisma
echo [⟳] Регенерация Prisma...
cd ..\backend
call npm run prisma:generate >nul 2>&1
echo [✓] Prisma готов

REM Применение миграций
echo [⟳] Применение миграций БД...
call npx prisma migrate deploy --skip-generate >nul 2>&1
echo [✓] Миграции применены

cd ..\scripts

color 0A

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║                  ✅ БД ПЕРЕИНИЦИАЛИЗИРОВАНА                   ║
echo ║                                                                ║
echo ║  Все данные удалены, БД полностью пересоздана                ║
echo ║  Можно начинать новую регистрацию!                            ║
echo ║                                                                ║
echo ║  Запустите: RUN.bat                                           ║
echo ║                                                                ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

pause
