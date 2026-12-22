@echo off
cd /d "%~dp0"
node -e "if (+process.versions.node.split('.')[0] < 24) process.exit(1)" || goto failed
call npm ci --no-audit --no-fund || goto failed
node server/dialogue/build.mjs || goto failed
echo Ready. Double-click Dialogue.cmd to play.
pause
exit /b 0
:failed
echo Check Node.js 24 and the network, then retry.
pause
exit /b 1
