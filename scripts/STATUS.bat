@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

cls
echo.
echo [ℹ] Статус системы Telegram Clone
echo.

echo [?] Проверка Node.js...
node --version >nul 2>&1 && (
    for /f "tokens=*" %%i in ('node --version') do echo [✓] Node.js %%i
) || (
    echo [✗] Node.js НЕ УСТАНОВЛЕН
)

echo [?] Проверка NPM...
npm --version >nul 2>&1 && (
    for /f "tokens=*" %%i in ('npm --version') do echo [✓] NPM %%i
) || (
    echo [✗] NPM НЕ УСТАНОВЛЕН
)

echo [?] Проверка Docker...
cd ..
docker --version >nul 2>&1 && (
    for /f "tokens=*" %%i in ('docker --version') do echo [✓] Docker %%i
) || (
    echo [✗] Docker НЕ УСТАНОВЛЕН
)
cd scripts

echo.
echo [?] Статус портов...
netstat -ano | find ":3000" >nul && echo [✓] Порт 3000 (Backend) - ЗАНЯТ || echo [✓] Порт 3000 - свободен
netstat -ano | find ":5173" >nul && echo [✓] Порт 5173 (Frontend) - ЗАНЯТ || echo [✓] Порт 5173 - свободен
netstat -ano | find ":5432" >nul && echo [✓] Порт 5432 (БД) - ЗАНЯТ || echo [✓] Порт 5432 - свободен

echo.
echo [?] Статус Node процессов...
tasklist | find /i "node.exe" >nul && (
    echo [✓] Node.js процессы запущены
) || (
    echo [✓] Node.js процессы не запущены
)

echo.
echo [?] Статус Docker контейнеров...
docker ps --filter "name=telegram" >nul 2>&1 && (
    echo [✓] Docker контейнеры есть
) || (
    echo [✓] Docker контейнеры не запущены
)

echo.
pause
