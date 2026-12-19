@echo off
cd /d "%~dp0"
if not exist "dist\index.html" (
    call npm.cmd run build
    if errorlevel 1 exit /b 1
)
setlocal
set "PREVIEW_URL=http://127.0.0.1:4386/"
node.exe -e "fetch(process.env.PREVIEW_URL,{signal:AbortSignal.timeout(2500)}).then(async r=>{if(!r.ok || await r.text()!==require('node:fs').readFileSync('dist/index.html','utf8')) process.exitCode=1}).catch(()=>process.exitCode=1)"
if not errorlevel 1 (
    start "" "%PREVIEW_URL%"
    exit /b 0
)
echo Keep this window open while presenting. Press Ctrl+C to stop the preview.
call npm.cmd run preview -- --port 4386 --strictPort --bypass-lock --open
if errorlevel 1 pause
