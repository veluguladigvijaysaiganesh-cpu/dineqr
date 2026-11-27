@echo off
set "NODE_DIR=C:\Users\leela sudha\AppData\Local\OpenAI\Codex\runtimes\cua_node\76f5b5935a63c7ba\bin"
set "GIT_DIR=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1110-973-0_26.1110.973.0_x64__3k8sg7r9htsxt\dependencies\native\git\cmd"
set "PNPM_CMD=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1110-973-0_26.1110.973.0_x64__3k8sg7r9htsxt\dependencies\bin\fallback\pnpm.cmd"
set "PATH=%NODE_DIR%;%GIT_DIR%;%PATH%"
"%PNPM_CMD%" %*

