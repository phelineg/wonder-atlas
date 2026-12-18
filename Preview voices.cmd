@echo off
setlocal
cd /d "%~dp0"
echo Wonder Atlas - Listen to Gideon, Justin Dore and Bengt
echo.
echo This generates only three Earth samples using Eleven Flash v2.5.
echo Estimated total at standard rates: 200 credits. Custom voice rates can cost more.
echo Previously generated clips are reused. The key is hidden and is not saved.
echo.
choice /C YN /M "Generate or open the samples"
if errorlevel 2 exit /b
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$ErrorActionPreference='Stop'; if (!$env:ELEVENLABS_API_KEY -and !(Test-Path '.qa/narration/preview.html')) { $secret=Read-Host 'Paste your ElevenLabs key, then press Enter' -AsSecureString; if (!$secret.Length) { exit 1 }; $env:ELEVENLABS_API_KEY=[System.Net.NetworkCredential]::new('', $secret).Password }; try { & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' preview; $result=$LASTEXITCODE } finally { Remove-Item Env:ELEVENLABS_API_KEY -ErrorAction SilentlyContinue }; exit $result"
if errorlevel 1 (
  echo Preview stopped. No further requests will be made.
  pause
  exit /b 1
)
start "" ".qa\narration\preview.html"
