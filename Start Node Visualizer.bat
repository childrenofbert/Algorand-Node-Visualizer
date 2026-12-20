@echo off
cd /d "%~dp0"
python -c "import pystray,webview,PIL" 2>nul
if errorlevel 1 python -m pip install pystray pywebview pillow
start "" pythonw tray\windows_tray.py
