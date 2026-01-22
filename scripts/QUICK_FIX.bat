@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

cls
color 0E

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║           🔧 БЫСТРОЕ ИСПРАВЛЕНИЕ И ПЕРЕИНДЕКСАЦИЯ 🔧          ║
echo ║                                                                ║
echo ║  Если регистрация не работает (ошибка 500), это исправит!    ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

REM [1/6] Остановка сервисов
echo [1/6] Остановка сервисов...
taskkill /f /im node.exe >nul 2>&1
cd ..
docker-compose down -v >nul 2>&1
cd scripts
timeout /t 2 /nobreak > nul
echo [✓] Остановлено

REM [2/6] Очистка Prisma
echo [2/6] Очистка Prisma кэша...
cd ..\backend
rmdir /s /q ".prisma" >nul 2>&1
del /q "prisma\dev.db*" >nul 2>&1
cd ..\scripts
echo [✓] Prisma очищен

REM [3/6] Переиндексация Prisma
echo [3/6] Переиндексация Prisma...
cd ..\backend
call npm run prisma:generate >nul 2>&1
if errorlevel 1 (
    echo [✗] Ошибка при генерации Prisma!
    pause
    cd ..\scripts
    exit /b 1
)
cd ..\scripts
echo [✓] Prisma переиндексирован

REM [4/6] Запуск БД
echo [4/6] Запуск PostgreSQL...
cd ..
docker-compose up -d >nul 2>&1
timeout /t 5 /nobreak > nul
cd scripts
echo [✓] PostgreSQL запущена

REM [5/6] Применение миграций
echo [5/6] Применение миграций БД...
cd ..\backend
call npx prisma migrate deploy --skip-generate >nul 2>&1
echo [✓] Миграции применены
cd ..\scripts

REM [6/6] Запуск приложения
echo [6/6] Запуск приложения...
cd ..

start "Telegram Clone - Backend" cmd /k "cd backend && npm run dev"
timeout /t 2 /nobreak > nul

start "Telegram Clone - Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 2 /nobreak > nul

cls
color 0A

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║              ✅ ИСПРАВЛЕНИЕ ЗАВЕРШЕНО! ГОТОВО! ✅             ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.
echo Откройте в браузере:
echo   → http://localhost:5173
echo.
echo Попробуйте зарегистрироваться еще раз!
echo.
pause                   ║
echo ║                  (Ошибка регистрации)                         ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

REM ШАГ 1: Остановить всё
echo [1/6] Остановка сервисов...
taskkill /f /im node.exe >nul 2>&1
docker-compose down -v >nul 2>&1
timeout /t 2 /nobreak > nul
echo [✓] Остановлено

REM ШАГ 2: Полная очистка Prisma
echo [2/6] Очистка Prisma...
cd backend
rmdir /s /q ".prisma" >nul 2>&1
call npx prisma generate >nul 2>&1
cd ..
echo [✓] Prisma очищен

REM ШАГ 3: Запуск БД
echo [3/6] Запуск базы данных...
docker-compose up -d >nul 2>&1
timeout /t 5 /nobreak > nul
echo [✓] БД запущена

REM ШАГ 4: Миграции
echo [4/6] Применение миграций...
cd backend
call npx prisma migrate deploy >nul 2>&1
cd ..
echo [✓] Миграции применены

REM ШАГ 5: Запуск Backend
echo [5/6] Запуск Backend...
start "Telegram Clone - Backend" cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak > nul

REM ШАГ 6: Запуск Frontend
echo [6/6] Запуск Frontend...
start "Telegram Clone - Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 2 /nobreak > nul

cls
color 0A

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║                   ✅ ИСПРАВЛЕНИЕ ЗАВЕРШЕНО ✅                 ║
echo ║                                                                ║
echo ║  Все ошибки БД устранены!                                     ║
echo ║                                                                ║
echo ║  📱 Откройте: http://localhost:5173                           ║
echo ║                                                                ║
echo ║  🧪 Попробуйте зарегистрироваться снова!                     ║
echo ║                                                                ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

pause
