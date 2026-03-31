$ErrorActionPreference = 'Stop'

$appDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceDir = Split-Path -Parent $appDir
$nodeDir = Join-Path $workspaceDir '.tools\node'
$npmCmd = Join-Path $nodeDir 'npm.cmd'

if (-not (Test-Path $npmCmd)) {
  throw "Local Node.js not found at $nodeDir"
}

$env:PATH = "$nodeDir;$env:PATH"
Set-Location $appDir

if (-not (Test-Path (Join-Path $appDir 'node_modules'))) {
  & $npmCmd install
}

& $npmCmd run build
