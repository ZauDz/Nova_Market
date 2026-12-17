# Renderiza las primeras páginas de un PDF a PNG usando la API de Windows.
param(
  [Parameter(Mandatory = $true)][string]$Pdf,
  [Parameter(Mandatory = $true)][string]$OutDir,
  [int]$Pages = 6,
  [double]$Scale = 2.0
)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFolder, Windows.Storage, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]

function Await($operation, [Type]$resultType) {
  $task = $asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($operation))
  $task.Wait(-1) | Out-Null
  $task.Result
}

New-Item -ItemType Directory -Force $OutDir | Out-Null
$pdfFile = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Pdf)) ([Windows.Storage.StorageFile])
$document = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($pdfFile)) ([Windows.Data.Pdf.PdfDocument])
$folder = Await ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($OutDir)) ([Windows.Storage.StorageFolder])

$total = [Math]::Min($Pages, $document.PageCount)
for ($i = 0; $i -lt $total; $i++) {
  $page = $document.GetPage($i)
  $name = ('pagina-{0:d2}.png' -f ($i + 1))
  $file = Await ($folder.CreateFileAsync($name, [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::ReadWrite)) ([Windows.Storage.Streams.IRandomAccessStream])
  $options = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $options.DestinationWidth = [uint32]([Math]::Round($page.Dimensions.Width * $Scale))
  Await ($page.RenderToStreamAsync($stream, $options)) ([Windows.Foundation.IAsyncAction]) | Out-Null
  Await ($stream.FlushAsync()) ([bool]) | Out-Null
  $stream.Dispose()
  Write-Output ("{0} -> {1}" -f $name, (Join-Path $OutDir $name))
}
Write-Output ("Paginas en el PDF: {0}" -f $document.PageCount)
