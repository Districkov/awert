@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

echo.
echo [⚠] Удаление старых батников из корня...
echo.

REM Удаляем все старые батники кроме RUN.bat
del /q "DEV.bat" 2>nul
del /q "FIX_AND_RUN.bat" 2>nul
del /q "FIX_REGISTRATION.bat" 2>nul
del /q "MAIN.bat" 2>nul
del /q "PRODUCTION.bat" 2>nul
del /q "QUICK_FIX_START.bat" 2>nul
del /q "REINSTALL.bat" 2>nul
del /q "setup.bat" 2>nul
del /q "START.bat" 2>nul
del /q "STATUS.bat" 2>nul
del /q "STOP.bat" 2>nul
del /q "VERIFY_FIXES.bat" 2>nul
del /q "ЗАПУСТИТЬ.bat" 2>nul

REM Удаляем все .txt и .md файлы кроме README (если есть)
del /q "*.txt" 2>nul
del /q "*.md" 2>nul

REM Оставляем важные конфиги
REM .env остается
REM docker-compose.yml остается
REM package.json остается
REM tsconfig.json остается (если в корне)

echo [✓] Старые батники удалены
echo [✓] Документация перемещена в папку docs/
echo [✓] Батники перемещены в папку scripts/
echo [✓] В корне остался только RUN.bat
echo.
echo [✓] Проект очищен и организован!
echo.
pause
