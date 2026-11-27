@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
node_modules\.bin\concurrently.CMD --kill-others-on-fail "node server/index.js" "cmd /c cd customer-app && node_modules\.bin\vite.CMD --port 5173 --host" "cmd /c cd admin-app && node_modules\.bin\vite.CMD --port 5174 --host" "cmd /c cd kds-app && node_modules\.bin\vite.CMD --port 5175 --host"

