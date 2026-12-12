$ErrorActionPreference = 'Stop'
$previewFile = Join-Path $PSScriptRoot '动态预览.html'
if (-not (Test-Path -LiteralPath $previewFile -PathType Leaf)) { throw 'Preview HTML is missing; extract the complete preview package first' }
Start-Process -FilePath $previewFile
