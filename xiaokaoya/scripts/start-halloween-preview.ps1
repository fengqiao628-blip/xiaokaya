$ErrorActionPreference = 'Stop'
$previewRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$previewScript = Join-Path $PSScriptRoot 'serve-halloween-preview.mjs'
$previewRuntime = Join-Path $previewRoot '.runtime/halloween-v1'
$previewUrl = 'http://127.0.0.1:64127/'
function Test-HalloweenPreview {
  try {
    $previewHealth = Invoke-WebRequest -Uri ($previewUrl + 'healthz') -UseBasicParsing -TimeoutSec 2
    return (($previewHealth.Content | ConvertFrom-Json).service -eq 'xiaokaoya-halloween-preview')
  } catch { return $false }
}
if (-not (Test-HalloweenPreview)) {
  $previewListeners = @(Get-NetTCPConnection -LocalPort 64127 -State Listen -ErrorAction SilentlyContinue)
  foreach ($previewListener in $previewListeners) {
    $previewExisting = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $previewListener.OwningProcess)
    if ($previewExisting.Name -ne 'node.exe' -or $previewExisting.CommandLine -notmatch '(?:^|[ /\\])serve-halloween-preview\.mjs(?:"|\s|$)') {
      throw 'Port 64127 is used by another program; no process was stopped'
    }
    Stop-Process -Id $previewExisting.ProcessId
  }
  $previewNode = (Get-Command node -CommandType Application | Select-Object -First 1).Source
  $previewChild = Start-Process -FilePath $previewNode -ArgumentList ('"' + $previewScript + '"') -WorkingDirectory $previewRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $previewRuntime 'server.stdout.log') -RedirectStandardError (Join-Path $previewRuntime 'server.stderr.log')
  $previewReady = $false
  for ($previewAttempt = 0; $previewAttempt -lt 20; $previewAttempt++) {
    if (Test-HalloweenPreview) { $previewReady = $true; break }
    if ($previewChild.HasExited) { throw 'Preview service exited; inspect server.stderr.log' }
    Start-Sleep -Milliseconds 250
  }
  if (-not $previewReady) { throw 'Preview service did not become ready' }
}
$previewHead = Invoke-WebRequest -Uri $previewUrl -Method Head -UseBasicParsing -TimeoutSec 5
if ($previewHead.StatusCode -ne 200) { throw 'Preview page did not respond' }
[pscustomobject]@{ Url=$previewUrl; Healthy=$true; StatusCode=$previewHead.StatusCode; OfflineFile=(Join-Path $previewRoot 'docs/design/万圣节-七位伙伴/动态预览.html') } | ConvertTo-Json -Compress
