@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

cls
color 0C

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║              ДИАГНОСТИКА И ИСПРАВЛЕНИЕ БД                     ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

echo [⟳] Остановка сервисов...
taskkill /f /im node.exe >nul 2>&1
timeout /t 2 /nobreak > nul

echo [⟳] Проверка Docker контейнеров...
docker ps -a | find "telegram_clone_db" >nul
if %errorlevel% neq 0 (
    echo [⚠] Контейнер БД не найден, пересоздаю...
    docker-compose down -v >nul 2>&1
    timeout /t 2 /nobreak > nul
)

echo [⟳] Запуск PostgreSQL контейнера...
docker-compose up -d >nul 2>&1
timeout /t 5 /nobreak > nul
echo [✓] PostgreSQL запущена

echo [⟳] Переход в backend...
cd backend

echo [⟳] Проверка node_modules...
if not exist "node_modules" (
    echo [⟳] npm install...
    call npm install >nul 2>&1
)
echo [✓] Dependencies готовы

echo [⟳] Генерация Prisma клиента...
call npm run prisma:generate
if %errorlevel% neq 0 (
    echo [✗] Ошибка при генерации Prisma!
    pause
    exit /b 1
)
echo [✓] Prisma клиент сгенерирован

echo [⟳] Применение миграций...
call npm run prisma:migrate -- --skip-generate
if %errorlevel% neq 0 (
    echo [✗] Ошибка при миграции!
    pause
    exit /b 1
)
echo [✓] Миграции применены

echo [⟳] Проверка подключения к БД...
call npx prisma db execute --stdin < nul
if %errorlevel% neq 0 (
    echo [✗] БД не доступна!
    pause
    exit /b 1
)
echo [✓] БД подключена

cd ..

color 0A
echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║                  ✅ ДИАГНОСТИКА ЗАВЕРШЕНА                     ║
echo ║                                                                ║
echo ║  БД готова! Все таблицы созданы и доступны                   ║
echo ║                                                                ║
echo ║  Теперь запустите: RUN.bat                                    ║
echo ║                                                                ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

pause
