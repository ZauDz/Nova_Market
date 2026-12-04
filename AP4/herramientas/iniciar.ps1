$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root
if (!(Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Instala Node.js y vuelve a abrir este archivo.' }
if (!(Test-Path node_modules)) {
  npm.cmd ci
  if ($LASTEXITCODE) { throw 'No se pudieron instalar las dependencias.' }
}
if (!(Get-NetTCPConnection -LocalPort 8304 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process cmd.exe -WorkingDirectory $root -ArgumentList '/k', 'npm.cmd run api'
}
if (!(Get-NetTCPConnection -LocalPort 8104 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process cmd.exe -WorkingDirectory $root -ArgumentList '/k', 'npm.cmd start -- --open'
} else {
  Start-Process 'http://localhost:8104'
}
Write-Output 'Nova Market: http://localhost:8104'
Write-Output 'Deja las terminales abiertas. Para la demostracion de modo avion utiliza el APK en Android.'
