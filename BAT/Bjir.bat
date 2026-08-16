@echo off
setlocal

:: Only launch the custom payment browser when the event is session_end.
if /I not "%~1"=="session_end" exit /b 0

:: The browser is in the neighboring "Klise Browser unpacked" folder.
set "customBrowser=%~dp0..\Klise Browser unpacked\photobooth-payment-browser.exe"

if not exist "%customBrowser%" (
    echo Payment browser not found: "%customBrowser%"
    exit /b 1
)

start "" "%customBrowser%"
exit /b 0
