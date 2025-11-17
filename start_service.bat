@echo off
start cmd /k "cd d:\code\Niuchat && venv\Scripts\activate && python server\server.py"
ping -n 5 127.0.0.1 > nul
start cmd /k "cd d:\code\Niuchat\client && python -m http.server 8000"