$ErrorActionPreference = "Stop"

$mongoUri = $env:MONGODB_URI
if (-not $mongoUri) {
  Write-Error "MONGODB_URI no esta definido."
  exit 1
}

$backupRoot = $env:BACKUP_PATH
if (-not $backupRoot) {
  Write-Error "BACKUP_PATH no esta definido."
  exit 1
}

$retentionDays = 14
if ($env:BACKUP_RETENTION_DAYS) {
  $retentionDays = [int]$env:BACKUP_RETENTION_DAYS
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $backupRoot $timestamp

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

& mongodump --uri $mongoUri --out $backupDir

Get-ChildItem -Path $backupRoot -Directory |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$retentionDays) } |
  ForEach-Object { Remove-Item -Recurse -Force $_.FullName }

Write-Output "Backup OK: $backupDir"
