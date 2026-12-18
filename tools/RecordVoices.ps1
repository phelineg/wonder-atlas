param([switch]$Check)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()

$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$node = Join-Path $env:ProgramFiles 'nodejs\node.exe'
if (!(Test-Path -LiteralPath $node)) { $node = (Get-Command node.exe -CommandType Application).Source }

$form = New-Object Windows.Forms.Form
$form.Text = 'Wonder Atlas | Record all voices'
$form.Font = New-Object Drawing.Font('Segoe UI', 10)
$form.AutoScaleMode = 'Dpi'
$form.BackColor = [Drawing.Color]::FromArgb(249,248,244)
$form.ForeColor = [Drawing.Color]::FromArgb(23,61,64)
$form.ClientSize = New-Object Drawing.Size(600,485)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false

function Add-VoiceControl($type, $caption, $x, $y, $width, $height) {
  $control = New-Object "Windows.Forms.$type"
  $control.Text = $caption
  $control.SetBounds($x,$y,$width,$height)
  $form.Controls.Add($control)
  return $control
}
$title = Add-VoiceControl Label 'Record Wonder Atlas' 26 18 545 40
$title.Font = New-Object Drawing.Font('Segoe UI Semibold',17)
$names = Add-VoiceControl Label 'Gideon  /  Justin Dore  /  Bengt' 28 62 540 25
$estimate = Add-VoiceControl Label 'Checking saved recordings...' 28 103 548 28
$estimate.Font = New-Object Drawing.Font('Segoe UI Semibold',11)
$warning = Add-VoiceControl Label 'Based on standard Flash rates. Custom voice rates can cost more.' 28 132 548 27
$keyLabel = Add-VoiceControl Label 'ElevenLabs API key' 28 176 548 24
$keyBox = Add-VoiceControl TextBox '' 30 202 540 30
$keyBox.UseSystemPasswordChar = $true
$keyBox.MaxLength = 512
$privacy = Add-VoiceControl Label 'The key is used for this run only. Existing clips are reused.' 28 235 548 28
$progress = Add-VoiceControl ProgressBar '' 30 282 540 16
$status = Add-VoiceControl Label 'Paste your key, then select Record voices to spend credits.' 28 309 548 85
$start = Add-VoiceControl Button 'Record voices' 30 409 250 47
$start.BackColor = $form.ForeColor
$start.ForeColor = [Drawing.Color]::White
$start.FlatStyle = 'Flat'
$start.Enabled = $false
$close = Add-VoiceControl Button 'Close' 420 409 150 47
$close.FlatStyle = 'Flat'
$close.Add_Click({ $form.Close() })
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 200
$state = @{process=$null; phase=''; remaining=0; line=$null; errors=$null; done=$false}
function Update-VoiceEstimate {
  $info = & $node tools/narrate.mjs estimate --json
  if ($LASTEXITCODE -ne 0) {throw 'Could not load the recording list. Check the Node.js installation.'}
  $plan = $info | ConvertFrom-Json
  $state.remaining = $plan.remaining
  $estimate.Text = '{0} of {1} clips saved   /   Est. cost {2:N0} credits' -f ($plan.total-$plan.remaining),$plan.total,$plan.credits
  $progress.Maximum = $plan.total
  $progress.Value = $plan.total-$plan.remaining
  if (!$plan.remaining) {
    $start.Text = 'Build offline audio'
    $status.Text = 'All recordings are saved. No key or credits needed.'
    $keyBox.Enabled = $false
    $start.Enabled = $true
  }
}
function Start-VoiceProcess([string]$phase) {
  $config = New-Object Diagnostics.ProcessStartInfo
  $config.FileName = $node
  $config.WorkingDirectory = $root
  $config.UseShellExecute = $false
  $config.CreateNoWindow = $true
  $config.RedirectStandardOutput = $true
  $config.RedirectStandardError = $true
  $config.Arguments = 'tools/narrate.mjs ' + $phase
  if ($phase -eq 'generate') {
    $config.Arguments += ' --confirm-full'
    $config.EnvironmentVariables['ELEVENLABS_API_KEY'] = $keyBox.Text.Trim()
  }
  $state.phase = $phase
  try { $state.process = [Diagnostics.Process]::Start($config) }
  finally { $config.EnvironmentVariables.Remove('ELEVENLABS_API_KEY'); $keyBox.Clear() }
  $state.errors = $state.process.StandardError.ReadToEndAsync()
  $state.line = $state.process.StandardOutput.ReadLineAsync()
  $timer.Start()
}
function Show-VoiceError([string]$message) {
  $timer.Stop()
  $keyBox.Clear()
  $status.ForeColor = [Drawing.Color]::DarkRed
  $status.Text = $message
  if ($state.process -and !$state.process.HasExited) { $timer.Start(); return }
  if ($state.process) { $state.process.Dispose(); $state.process=$null }
  $close.Text = 'Close'
  $keyBox.Enabled = $true
  $start.Enabled = $false
  $start.Text = 'Resume recording'
  try { Update-VoiceEstimate } catch { $estimate.Text='Could not refresh the estimate.' }
  $status.Text = $message
}
$keyBox.Add_TextChanged({
  $start.Enabled = !$state.done -and !$state.process -and !!$keyBox.Text.Trim()
})
$start.Add_Click({
  if ($state.process -or $state.done) {return}
  $start.Enabled=$false
  $close.Text='Stop'
  $keyBox.Enabled=$false
  $status.ForeColor=$form.ForeColor
  try {
    if ($state.remaining) {
      $status.Text='Starting recordings...'
      Start-VoiceProcess generate
    } else {
      $status.Text='Building offline audio...'
      Start-VoiceProcess pack
    }
  } catch { Show-VoiceError $_.Exception.Message }
})
$timer.Add_Tick({
  try {
    $proc = $state.process
    while ($state.line.IsCompleted) {
      $line = $state.line.GetAwaiter().GetResult()
      if ($null -eq $line) { break }
      if ($line -match '^(\d+)/(\d+) (.+)$') {
        $progress.Value=$progress.Maximum-[int]$Matches[2]+[int]$Matches[1]-1
        $status.Text = 'Recording ' + $Matches[3] + '   /   ' + $progress.Value + ' of ' + $progress.Maximum + ' saved'
      }
      $state.line = $proc.StandardOutput.ReadLineAsync()
    }
    if (!$proc.HasExited -or !$state.line.IsCompleted -or !$state.errors.IsCompleted) {return}
    $timer.Stop()
    $message = $state.errors.GetAwaiter().GetResult().Trim()
    $code = $proc.ExitCode
    $proc.Dispose()
    $state.process = $null
    if ($code -ne 0) {
      if (!$message) { $message='The recorder stopped. Check the connection and try again.' }
      Show-VoiceError $message
    } elseif ($state.phase -eq 'generate') {
      $progress.Value=$progress.Maximum
      $status.Text='Building offline audio...'
      Start-VoiceProcess pack
    } else {
      $state.done=$true
      $estimate.Text='All recordings are saved.'
      $status.Text='Offline audio is ready for testing. You can close this window.'
      $start.Text='Finished'
      $close.Text='Close'
    }
  } catch { Show-VoiceError $_.Exception.Message }
})
$form.Add_FormClosing({
  param($sender,$eventArgs)
  if ($state.process -and !$state.process.HasExited) {
    $timer.Stop()
    $choice=[Windows.Forms.MessageBox]::Show($form,'Stop now? Saved clips will be kept. The current clip may already have used credits.','Wonder Atlas','YesNo','Question')
    if ($choice -eq 'Yes') {
      if (!$state.process.HasExited) { $state.process.Kill() }
      $state.process.Dispose()
    } else {
      $eventArgs.Cancel=$true
      $timer.Start()
    }
  }
})
try {
  Update-VoiceEstimate
  if ($Check) { Write-Output $estimate.Text; return }
  $form.Add_Shown({ $form.Activate(); if ($keyBox.Enabled) { [void]$keyBox.Focus() } })
  [void]$form.ShowDialog()
} finally {
  $timer.Dispose()
  $form.Dispose()
}
