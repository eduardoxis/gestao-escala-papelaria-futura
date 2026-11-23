@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 24 com a opcao npm e depois execute este arquivo novamente.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo O npm nao foi encontrado. Reinstale o Node.js 24 incluindo npm e Add to PATH.
  pause
  exit /b 1
)
call npm ci --no-audit --no-fund
if errorlevel 1 (
  echo A instalacao nao foi concluida. Confira a conexao e a mensagem acima.
  pause
  exit /b 1
)
if not exist ".env.local" copy /y ".env.example" ".env.local" >nul
echo Instalacao concluida. Configure .env.local conforme README.md.
echo Depois execute VERIFICAR.cmd e INICIAR.cmd.
pause
