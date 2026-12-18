@echo off
setlocal
cd /d "%~dp0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$ErrorActionPreference='Stop'; Write-Host 'Wonder Atlas - complete narration in English, French and Swedish'; & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' estimate; if ($LASTEXITCODE -ne 0) {exit 1}; if ((Read-Host 'Generate all remaining clips using your ElevenLabs credits? Type YES to continue') -ne 'YES') {exit 0}; if (!$env:ELEVENLABS_API_KEY) { $secret=Read-Host 'Paste your ElevenLabs key, then press Enter' -AsSecureString; if (!$secret.Length) { exit 1 }; $env:ELEVENLABS_API_KEY=[System.Net.NetworkCredential]::new('', $secret).Password }; try { & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' generate --confirm-full; $result=$LASTEXITCODE; if ($result -eq 0) { & 'C:\Program Files\nodejs\node.exe' 'tools/narrate.mjs' pack; $result=$LASTEXITCODE }; if ($result -eq 0) {Write-Host 'Offline recordings are ready for testing.'} } finally { Remove-Item Env:ELEVENLABS_API_KEY -ErrorAction SilentlyContinue }; exit $result"
if errorlevel 1 (
  echo Stopped. Completed recordings have been saved.
  pause
  exit /b 1
)
pause
