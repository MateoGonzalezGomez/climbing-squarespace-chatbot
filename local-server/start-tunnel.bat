@echo off
REM Windows batch script to start ngrok tunnel
REM Usage: start-tunnel.bat

echo Starting ngrok tunnel for Climbing Chatbot Local Server...
echo.

REM Check if ngrok is installed
where ngrok >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: ngrok is not installed or not in PATH
    echo Please install ngrok first:
    echo   1. Visit https://ngrok.com/download
    echo   2. Or use Chocolatey: choco install ngrok
    echo.
    pause
    exit /b 1
)

REM Check if .env.tunnel exists
if not exist ".env.tunnel" (
    echo ERROR: .env.tunnel file not found
    echo Please copy .env.tunnel.template to .env.tunnel and configure it
    echo.
    pause
    exit /b 1
)

REM Create logs directory if it doesn't exist
if not exist "logs" mkdir logs

REM Start the tunnel manager
echo Starting tunnel manager...
node tunnel-manager.js start

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: Failed to start tunnel
    echo Check the logs for more details
    pause
    exit /b 1
)

echo.
echo Tunnel started successfully!
echo Check the console output above for the tunnel URL
echo Or run: npm run tunnel:status
echo.
pause