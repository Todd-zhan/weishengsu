@echo off
chcp 65001 >nul
title 维他星 - 本地预览
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js。请先安装 Node.js 18 或更高版本，或直接双击 index.html 使用离线模式。
  pause
  exit /b 1
)
echo 正在启动维他星本地预览...
start "" "http://127.0.0.1:4173"
node server.mjs
pause
