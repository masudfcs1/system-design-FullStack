param(
  [ValidateSet("dev", "start")]
  [string]$Mode = "dev"
)

Write-Host "Launching SystemForge Full-Stack ($Mode)..." -ForegroundColor Cyan
node "$PSScriptRoot\scripts\run-all.mjs" $Mode
