$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
# Respeta las instalaciones del usuario; usa las herramientas de esta sesión si existen.
$localTools = Join-Path $env:LOCALAPPDATA 'Temp\opencode\android-ap4'
if (!$env:ANDROID_HOME) {
  if (Test-Path "$env:LOCALAPPDATA\Android\Sdk") { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
  elseif (Test-Path "$localTools\sdk") { $env:ANDROID_HOME = "$localTools\sdk" }
}
if (!$env:JAVA_HOME) {
  if (Test-Path 'C:\Program Files\Android\Android Studio\jbr') { $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr' }
  elseif (Test-Path "$localTools\java") { $env:JAVA_HOME = (Get-ChildItem "$localTools\java" -Directory | Select-Object -First 1).FullName }
}
if (!$env:JAVA_HOME -or !$env:ANDROID_HOME) { throw 'Instala Android Studio/SDK y configura JAVA_HOME y ANDROID_HOME. Consulta README.md.' }
if (!(Test-Path node_modules)) { npm.cmd ci; if ($LASTEXITCODE) { throw 'Falló npm ci' } }
npm.cmd run android:sync
if ($LASTEXITCODE) { throw 'Falló la compilación web o cap sync.' }
Push-Location android
try {
  .\gradlew.bat assembleDebug
  if ($LASTEXITCODE) { throw 'Falló Gradle; consulta el mensaje anterior.' }
} finally { Pop-Location }
Write-Output "APK: $PSScriptRoot\android\app\build\outputs\apk\debug\app-debug.apk"
