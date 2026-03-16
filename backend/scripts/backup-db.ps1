param(
  [string]$ContainerName = "arduino_postgres",
  [string]$DatabaseName = "arduino_store",
  [string]$DatabaseUser = "arduino_user",
  [string]$OutputDir = ".\\backups"
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$fileName = "$DatabaseName`_$timestamp.dump"

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

Write-Host "Generando backup $fileName desde $ContainerName"
docker exec $ContainerName sh -lc "pg_dump -U `"$DatabaseUser`" -d `"$DatabaseName`" -Fc -f `"/tmp/$fileName`""
docker cp "${ContainerName}:/tmp/$fileName" "$OutputDir\\$fileName"
docker exec $ContainerName rm -f "/tmp/$fileName"

Write-Host "Backup listo en $OutputDir\\$fileName"
