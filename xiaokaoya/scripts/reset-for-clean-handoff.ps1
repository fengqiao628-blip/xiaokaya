$ErrorActionPreference='Stop'
$taskRoot=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$taskWorkspace=(Split-Path -Parent $taskRoot)
$taskSource=[IO.Path]::GetFullPath((Join-Path $env:APPDATA 'Xiaokaoya'))
if($taskSource -ne 'C:\Users\ADMIN\AppData\Roaming\Xiaokaoya'){throw 'Unexpected application profile path'}
if(@(Get-Process -Name Xiaokaoya,'小考鸭' -ErrorAction SilentlyContinue).Count){throw '请先保存并退出小考鸭；未清空任何内容'}
$taskVerified=Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/delivery-0.10.38/before-reset.json') -Raw|ConvertFrom-Json
if(!$taskVerified.readbackValidated -or !$taskVerified.sourceUnchanged){throw 'Verified pre-reset backup required'}
if((Get-FileHash -LiteralPath $taskVerified.output).Hash -ne $taskVerified.outputSha256){throw 'Backup checksum mismatch'}
$taskBackupRoot=(Resolve-Path -LiteralPath (Join-Path $taskWorkspace '私人备份')).Path
$taskArchive=[IO.Path]::GetFullPath((Join-Path $taskBackupRoot ('清空前完整资料-0.10.38-'+[DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss'))))
if(!$taskArchive.StartsWith($taskBackupRoot+'\',[StringComparison]::OrdinalIgnoreCase) -or (Test-Path -LiteralPath $taskArchive)){throw 'Unsafe archive destination'}
$taskEntries=@(Get-Item -LiteralPath $taskSource)+@(Get-ChildItem -LiteralPath $taskSource -Recurse -Force)
if($taskEntries|Where-Object{($_.Attributes -band [IO.FileAttributes]::ReparsePoint)-ne 0}){throw 'Linked profile entry; reset stopped'}
if((Get-Item -LiteralPath $taskBackupRoot).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked backup root'}
$taskFiles=@(Get-ChildItem -LiteralPath $taskSource -File -Recurse -Force)
$taskManifest=foreach($file in $taskFiles){[pscustomobject]@{RelativePath=$file.FullName.Substring($taskSource.Length+1);Bytes=$file.Length;Sha256=(Get-FileHash -LiteralPath $file.FullName).Hash}}
# Both absolute move targets were checked above. The entire old profile remains recoverable.
Move-Item -LiteralPath $taskSource -Destination $taskArchive
foreach($entry in $taskManifest){$copy=[IO.Path]::GetFullPath((Join-Path $taskArchive $entry.RelativePath));if(!$copy.StartsWith($taskArchive+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Archive entry escaped root'};if((Get-FileHash -LiteralPath $copy).Hash -ne $entry.Sha256){throw 'Archived profile checksum mismatch'}}
New-Item -ItemType Directory -Path $taskSource|Out-Null
$taskOldMusic=Join-Path $taskArchive 'music';$taskNewMusic=Join-Path $taskSource 'music'
if(Test-Path -LiteralPath $taskOldMusic){Copy-Item -LiteralPath $taskOldMusic -Destination $taskNewMusic -Recurse;foreach($entry in $taskManifest|Where-Object{$_.RelativePath.StartsWith('music\')}){if((Get-FileHash -LiteralPath (Join-Path $taskSource $entry.RelativePath)).Hash -ne $entry.Sha256){throw 'Music copy mismatch'}}}
$taskManifest|ConvertTo-Json -Depth 5|Set-Content -LiteralPath (Join-Path $taskRoot '.runtime/delivery-0.10.38/old-profile-files.json') -Encoding utf8
[pscustomobject]@{AppliedAt=[DateTime]::UtcNow.ToString('o');Profile=$taskSource;Archive=$taskArchive;OldDataset=$taskVerified.datasetId;ArchiveFiles=$taskManifest.Count;OldProfileFullyArchived=$true;OnlyMusicCarriedForward=$true;FactoryFirstLaunchVerified=$false}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $taskRoot '.runtime/delivery-0.10.38/reset-applied.json') -Encoding utf8
Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/delivery-0.10.38/reset-applied.json') -Raw
