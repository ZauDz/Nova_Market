# Exporta el informe DOCX a PDF con Microsoft Word (COM), actualizando campos e indice.
param(
  [Parameter(Mandatory = $true)][string]$Docx,
  [Parameter(Mandatory = $true)][string]$Pdf
)

$ErrorActionPreference = 'Stop'
$docxPath = (Resolve-Path $Docx).Path
$pdfPath = [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Pdf))

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($docxPath, $false, $false)
  $doc.Fields.Update() | Out-Null
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Repaginate()
  $pages = $doc.ComputeStatistics(2)   # wdStatisticPages
  $words = $doc.ComputeStatistics(0)   # wdStatisticWords
  $doc.Save()
  $doc.ExportAsFixedFormat($pdfPath, 17)   # wdExportFormatPDF
  $doc.Close($false)
  Write-Output ("PDF generado: {0} ({1} paginas, {2} palabras)" -f $pdfPath, $pages, $words)
} finally {
  $word.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
