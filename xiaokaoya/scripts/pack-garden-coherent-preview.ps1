$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$taskStage = Join-Path $taskRoot '.runtime/garden-v5/package/花间小园丁-头身协调V5'
$taskZip = Join-Path $taskRoot 'docs/design/花间小园丁-七位伙伴四态预览V5.zip'
$taskRecord = Join-Path $taskRoot '.runtime/garden-v5/package.json'
node (Join-Path $PSScriptRoot 'pack-garden-coherent-preview.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Garden gaze preview validation failed' }
Compress-Archive -LiteralPath $taskStage -DestinationPath $taskZip -CompressionLevel Optimal -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$taskFiles = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/garden-v5/package-files.json') -Raw | ConvertFrom-Json
$taskArchive = [System.IO.Compression.ZipFile]::OpenRead($taskZip)
try {
  foreach ($taskFile in $taskFiles.files) {
    $taskSuffix = '/' + $taskFile.relativePath.Replace('\','/')
    $taskEntry = @($taskArchive.Entries | Where-Object { $_.FullName.Replace('\','/').EndsWith($taskSuffix) })
    if ($taskEntry.Count -ne 1) { throw ('Archive entry missing or duplicated: ' + $taskFile.relativePath) }
    $taskStream = $taskEntry[0].Open()
    $taskSha = [System.Security.Cryptography.SHA256]::Create()
    try { $taskDigest = [BitConverter]::ToString($taskSha.ComputeHash($taskStream)).Replace('-','').ToLowerInvariant() }
    finally { $taskStream.Dispose(); $taskSha.Dispose() }
    if ($taskDigest -ne $taskFile.sha256) { throw ('Archive content mismatch: ' + $taskFile.relativePath) }
  }
  $taskResult = [ordered]@{ passed = $true; file = $taskZip; bytes = (Get-Item -LiteralPath $taskZip).Length; entries = $taskArchive.Entries.Count; sha256 = (Get-FileHash -LiteralPath $taskZip -Algorithm SHA256).Hash.ToLowerInvariant(); verifiedFiles = $taskFiles.files.Count }
  $taskResult | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $taskRecord -Encoding utf8
  $taskResult | ConvertTo-Json -Depth 8 -Compress
}
finally { $taskArchive.Dispose() }
