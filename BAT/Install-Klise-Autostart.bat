@echo off
setlocal

:: This installer is portable as long as BAT and klise-midtrans-node
:: remain neighboring folders inside the copied KLISE folder.
set "taskProject=%~dp0..\klise-midtrans-node"
set "taskLauncher=%~dp0Start-Klise-Server.vbs"
set "taskShortcutInstaller=%~dp0Install-Klise-Autostart.vbs"
set "taskStartup=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "taskShortcut=%taskStartup%\KLISE Node Server.lnk"

if not exist "%taskProject%\src\server.js" (
    echo KLISE server was not found at:
    echo "%taskProject%"
    pause
    exit /b 1
)

if not exist "%taskLauncher%" (
    echo Server launcher was not found:
    echo "%taskLauncher%"
    pause
    exit /b 1
)

if not exist "%taskShortcutInstaller%" (
    echo Startup shortcut installer was not found:
    echo "%taskShortcutInstaller%"
    pause
    exit /b 1
)

for /f "delims=" %%I in ('where node.exe 2^>nul') do if not defined taskNode set "taskNode=%%I"
if not defined taskNode (
    echo Node.js is not installed. Install Node.js 22 or newer, then run this installer again.
    pause
    exit /b 1
)

if /I "%~1"=="--check" (
    echo KLISE autostart files and Node.js were found.
    exit /b 0
)

if not exist "%taskProject%\node_modules\express\package.json" (
    echo Installing KLISE server dependencies...
    pushd "%taskProject%"
    call npm.cmd install --omit=dev
    if errorlevel 1 (
        popd
        echo Dependency installation failed.
        pause
        exit /b 1
    )
    popd
)

cscript.exe //nologo "%taskShortcutInstaller%" "%taskLauncher%" "%taskNode%" "%taskShortcut%"

if errorlevel 1 (
    echo Unable to create the Windows Startup shortcut.
    pause
    exit /b 1
)

:: Start the Node server immediately. Future Windows logins use the shortcut.
start "" wscript.exe "%taskLauncher%" "%taskNode%"

echo.
echo KLISE Node Server autostart is installed for this Windows user.
echo The payment browser is not launched by this installer.
pause
exit /b 0
