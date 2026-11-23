@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 24 para abrir o Gestão Escala Papelaria Futura.
  pause
  exit /b 1
)
if not exist "node_modules\firebase-admin\package.json" (
  echo Instale as dependencias com npm ci antes de iniciar.
  pause
  exit /b 1
)
echo Acesse http://127.0.0.1:4173 no navegador.
node --env-file-if-exists=.env.local tools/servidor-local.mjs
if errorlevel 1 pause
