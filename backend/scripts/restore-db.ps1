param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$ContainerName = "arduino_postgres",
  [string]$DatabaseName = "arduino_store",
  [string]$DatabaseUser = "arduino_user"
)

if (-not (Test-Path $BackupFile)) {
  throw "No existe el archivo $BackupFile"
}

$fileName = Split-Path -Leaf $BackupFile

Write-Host "Restaurando $BackupFile sobre $DatabaseName en $ContainerName"
docker cp $BackupFile "${ContainerName}:/tmp/$fileName"
docker exec $ContainerName sh -lc "pg_restore --clean --if-exists --no-owner -U `"$DatabaseUser`" -d `"$DatabaseName`" `"/tmp/$fileName`""
docker exec $ContainerName rm -f "/tmp/$fileName"

Write-Host "Restore completado"
