@echo off
set "folder=%~dp0"
start "" msedge.exe --app="file:///%folder:\=/%index.html"
