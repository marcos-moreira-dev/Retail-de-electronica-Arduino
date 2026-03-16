# 05 BACKUP Y RESTORE POSTGRES

- Ambito: backend local con Docker Compose

## Backup

Linux/macOS:

```bash
./scripts/backup-db.sh
```

Windows PowerShell:

```powershell
./scripts/backup-db.ps1
```

## Restore

Linux/macOS:

```bash
./scripts/restore-db.sh ./backups/arduino_store_YYYYMMDD_HHMMSS.dump
```

Windows PowerShell:

```powershell
./scripts/restore-db.ps1 -BackupFile .\backups\arduino_store_YYYYMMDD_HHMMSS.dump
```

## Convencion

- usa el contenedor `arduino_postgres`
- genera archivos `.dump` en `backend/backups/`
- no depende de `pg_dump` instalado en host

## Precaucion

`restore` reemplaza el contenido de la base destino usando `pg_restore --clean --if-exists`.

## Relacionado

- `07_BACKUP_PROGRAMADO_WINDOWS_Y_LINUX.md`
