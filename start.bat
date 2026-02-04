@echo off

if not exist "node_modules\" (
    call npm install
    echo.
    echo [+] Modules installed successfully!
    echo.
) else (
    echo [+] Node modules found!
    echo.
)

echo [*] Deploy js
node deploy.js
echo.

echo [*] Starting bot...
node bot.js
pause
