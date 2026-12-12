$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$taskDirectory = Join-Path $taskRoot '.runtime/update-0.10.25'
$taskPrevious = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/update-0.10.24/shortcuts.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$taskExpected = [IO.Path]::GetFullPath((Join-Path $taskRoot '.runtime/installed/Xiaokaoya.exe'))
$taskShell = New-Object -ComObject WScript.Shell
$taskResults = foreach ($taskPrior in $taskPrevious) {
  if (-not (Test-Path -LiteralPath $taskPrior.Path)) { throw ('Shortcut missing: ' + $taskPrior.Path) }
  $taskLink = $taskShell.CreateShortcut($taskPrior.Path)
  $taskTarget = [IO.Path]::GetFullPath($taskLink.TargetPath)
  if ($taskTarget -ne $taskExpected) { throw ('Unexpected shortcut target: ' + $taskTarget) }
  $taskExists = Test-Path -LiteralPath $taskTarget
  if (-not $taskExists) { throw ('Shortcut target missing: ' + $taskTarget) }
  $taskVersion = (Get-Item -LiteralPath $taskTarget).VersionInfo.ProductVersion
  if ($taskVersion -ne '0.10.25.0') { throw ('Unexpected target version: ' + $taskVersion) }
  [pscustomobject]@{ Path = $taskPrior.Path; Target = $taskTarget; TargetExists = $taskExists; Version = $taskVersion }
}
$taskResults | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $taskDirectory 'shortcuts.json') -Encoding utf8
$taskResults | Select-Object Version,TargetExists
