$ErrorActionPreference = 'Stop'
$taskRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$taskSource = Join-Path $taskRoot 'docs/design/周末野餐团-七位伙伴'
if (-not (Test-Path -LiteralPath $taskSource -PathType Container)) { throw 'Picnic preview folder missing' }
$taskZip = Join-Path $taskRoot 'docs/design/周末野餐团-七位伙伴四态预览V1.zip'
$taskRecord = Join-Path $taskRoot '.runtime/weekend-picnic-v1/package.json'
node (Join-Path $PSScriptRoot 'pack-weekend-picnic-preview.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Picnic preview validation failed' }
Compress-Archive -LiteralPath $taskSource -DestinationPath $taskZip -CompressionLevel Optimal -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$taskArchive = [System.IO.Compression.ZipFile]::OpenRead($taskZip)
try {
  $taskFiles = @('动态预览.html', 'manifest.json', '七位伙伴-四态总览.png')
  foreach ($taskFile in $taskFiles) {
    $taskEntry = @($taskArchive.Entries | Where-Object { $_.FullName.Replace('\','/').EndsWith('/' + $taskFile) })
    if ($taskEntry.Count -ne 1) { throw ('Archive entry missing or duplicated: ' + $taskFile) }
    $taskStream = $taskEntry[0].Open()
    $taskSha = [System.Security.Cryptography.SHA256]::Create()
    try { $taskDigest = [BitConverter]::ToString($taskSha.ComputeHash($taskStream)).Replace('-','').ToLowerInvariant() }
    finally { $taskStream.Dispose(); $taskSha.Dispose() }
    if ($taskDigest -ne (Get-FileHash -LiteralPath (Join-Path $taskSource $taskFile) -Algorithm SHA256).Hash.ToLowerInvariant()) { throw ('Archive content mismatch: ' + $taskFile) }
  }
  $taskResult = [ordered]@{ passed = $true; file = $taskZip; bytes = (Get-Item -LiteralPath $taskZip).Length; entries = $taskArchive.Entries.Count; sha256 = (Get-FileHash -LiteralPath $taskZip -Algorithm SHA256).Hash.ToLowerInvariant(); verifiedEntries = $taskFiles }
  $taskResult | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $taskRecord -Encoding utf8
  $taskResult | ConvertTo-Json -Depth 8 -Compress
}
finally { $taskArchive.Dispose() }
