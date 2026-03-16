# 07 BACKUP PROGRAMADO WINDOWS Y LINUX

- Ambito: operacion minima de PostgreSQL para esta V1

## Objetivo

Programar los scripts ya existentes sin reescribirlos.

## Linux con cron

Ejemplo diario a las 02:15:

```cron
15 2 * * * cd /ruta/al/backend && ./scripts/backup-db.sh >> ./backups/backup.log 2>&1
```

## Windows con Task Scheduler

Ejemplo desde PowerShell:

```powershell
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `".\scripts\backup-db.ps1`""
$trigger = New-ScheduledTaskTrigger -Daily -At 2:15AM
Register-ScheduledTask -TaskName "ArduinoStoreBackup" -Action $action -Trigger $trigger -Description "Backup diario PostgreSQL backend"
```

## Politica minima recomendada

- backup diario
- retencion local corta
- copia fuera de la maquina cuando el entorno lo permita
- prueba de restore al menos una vez por ciclo operativo

## Verificacion

Despues del primer job programado:

1. confirmar que aparece un `.dump` nuevo en `backups/`
2. revisar el log del job
3. probar un restore en entorno no productivo
