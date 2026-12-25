@echo off
rem Serves docs\ for phone testing on http://<this PC's 192.168.5.* address>:65269/
rem Runs from any folder and leaves the current directory alone. Stop it with Ctrl+C or by
rem closing the window. Optional overrides before running:
rem   set NET=all     (serve on both the 192.168.5.* and 10.0.0.* networks)
rem   set PORT=8080   (another port; PORT=0 picks a random free one)
setlocal
if not defined NET set NET=192.168.5
if /i "%NET%"=="all" set NET=
"%~dp0.tools\node\node.exe" "%~dp0tools\serve.mjs"
endlocal
