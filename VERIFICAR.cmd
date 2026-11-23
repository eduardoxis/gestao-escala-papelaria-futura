@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 24 para verificar este projeto.
  pause
  exit /b 1
)
node --env-file-if-exists=.env.local tools/verificar-config.mjs
pause
