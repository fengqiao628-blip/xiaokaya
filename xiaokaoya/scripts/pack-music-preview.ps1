$ErrorActionPreference = 'Stop'
& node scripts/pack-music-preview.mjs
if ($LASTEXITCODE -ne 0) { throw 'Preview verification failed' }
$taskRoot = (Get-Location).Path
$taskSource = (Resolve-Path -LiteralPath 'docs/design/乐器主题-七位伙伴').Path
$taskArchive = Join-Path $taskRoot 'docs/design/森林小小乐团-七位伙伴四态预览V3.zip'
if (!$taskSource.StartsWith($taskRoot + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Source outside workspace' }
if (Test-Path -LiteralPath $taskArchive) {
  $taskPrevious = Get-Content -LiteralPath '.runtime/music-v1/package.json' -Raw | ConvertFrom-Json
  if ((Get-FileHash -LiteralPath $taskArchive).Hash -ne $taskPrevious.Sha256) { throw 'Existing generated archive was changed externally' }
}
Compress-Archive -LiteralPath $taskSource -DestinationPath $taskArchive -CompressionLevel Optimal -Force
$taskZip = [IO.Compression.ZipFile]::OpenRead($taskArchive)
try {
  foreach ($taskName in @('动态预览.html', 'manifest.json', '七位伙伴-四态总览.png')) {
    $taskEntries = @($taskZip.Entries | Where-Object { $_.FullName.EndsWith('/' + $taskName) })
    if ($taskEntries.Count -ne 1) { throw "Archive entry missing: $taskName" }
    $taskStream = $taskEntries[0].Open()
    try {
      $taskSha = [Security.Cryptography.SHA256]::Create()
      $taskHash = [Convert]::ToHexString($taskSha.ComputeHash($taskStream))
      if ($taskHash -ne (Get-FileHash -LiteralPath (Join-Path $taskSource $taskName)).Hash) { throw "Archived file differs: $taskName" }
    } finally { $taskStream.Dispose() }
  }
  $taskCount = $taskZip.Entries.Count
} finally { $taskZip.Dispose() }
@{ Archive=$taskArchive; Entries=$taskCount; Bytes=(Get-Item -LiteralPath $taskArchive).Length; Sha256=(Get-FileHash -LiteralPath $taskArchive).Hash; OfflineHtmlExactMatch=$true; ManifestExactMatch=$true; OverviewExactMatch=$true; LabelsVerified=$true } | ConvertTo-Json | Set-Content -LiteralPath '.runtime/music-v1/package.json' -Encoding UTF8
Get-Content -LiteralPath '.runtime/music-v1/package.json' -Raw
