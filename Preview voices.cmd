@echo off
setlocal
cd /d "%~dp0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$ErrorActionPreference='Stop'; & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' preview --check; if ($LASTEXITCODE -eq 2) { if ((Read-Host 'Spend credits on the missing previews only? Type YES to continue') -ne 'YES') {exit 0}; if (!$env:ELEVENLABS_API_KEY) { $secret=Read-Host 'Paste your ElevenLabs key, then press Enter' -AsSecureString; if (!$secret.Length) { exit 1 }; $env:ELEVENLABS_API_KEY=[System.Net.NetworkCredential]::new('', $secret).Password } } elseif ($LASTEXITCODE -ne 0) { exit 1 }; try { & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' preview; $result=$LASTEXITCODE } finally { Remove-Item Env:ELEVENLABS_API_KEY -ErrorAction SilentlyContinue }; exit $result"
if errorlevel 1 (
  echo Stopped. Completed recordings have been saved.
  pause
  exit /b 1
)
if exist ".qa\narration\preview.html" start "" ".qa\narration\preview.html"
