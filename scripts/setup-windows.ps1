$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
}

python -m pip install -r backend/requirements-dev.txt
python -m playwright install chromium
python backend/scripts/generate_dataset.py
python backend/scripts/preprocess_dataset.py
Set-Location frontend
npm install
Set-Location $root
Write-Host "Setup complete. Run .\scripts\start-local.ps1"
