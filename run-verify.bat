@echo off
setlocal
set "MARVIS_NATIVE_DIR=C:\Users\yq\Marvis\Application\1.60.3700.78\win32-native"
set "MARVIS_QIMEI36=05f4846d5063129c1c60b8a5450e08a7ad1c3fd6b8c307f49d70326b"
set "NODE=C:\Program Files\nodejs\node.exe"
if not exist "%NODE%" set "NODE=node"
cd /d "C:\Users\yq\Desktop\AI\dsh-connect-marvis"
"%NODE%" probe\verify.mjs
pause