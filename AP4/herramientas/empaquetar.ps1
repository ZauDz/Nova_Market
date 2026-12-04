param([string]$Destination = (Join-Path $PSScriptRoot '..\..\Entrega_Semana4\AP4_Diaz_Zaury.zip'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Destination = [IO.Path]::GetFullPath($Destination)
New-Item -ItemType Directory -Path (Split-Path $Destination) -Force | Out-Null
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream = [IO.File]::Open($Destination, [IO.FileMode]::Create)
$zip = New-Object IO.Compression.ZipArchive($stream, [IO.Compression.ZipArchiveMode]::Create)
try {
  function Get-ProjectFiles([string]$folder) {
    foreach ($item in Get-ChildItem -LiteralPath $folder -Force) {
      $relative = $item.FullName.Substring($root.Length + 1).Replace('\', '/')
      if ($item.PSIsContainer) {
        if ($item.Name -in @('node_modules','.git','.angular','.gradle','.idea','build','www','coverage')) { continue }
        if ($relative -in @('servidor/datos','android/app/src/main/assets')) { continue }
        Get-ProjectFiles $item.FullName
      } elseif ($relative -notmatch '(local\.properties|\.log|\.apk)$') { $item }
    }
  }
  $files = Get-ProjectFiles $root
  foreach ($file in $files) {
    $relative = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $relative, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally { $zip.Dispose(); $stream.Dispose() }
Get-Item $Destination | Select-Object FullName, Length
