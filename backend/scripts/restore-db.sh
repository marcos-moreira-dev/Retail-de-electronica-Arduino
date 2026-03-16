#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Uso: ./scripts/restore-db.sh ./backups/archivo.dump" >&2
  exit 1
fi

BACKUP_FILE="$1"
if [ ! -f "${BACKUP_FILE}" ]; then
  echo "No existe el archivo ${BACKUP_FILE}" >&2
  exit 1
fi

CONTAINER_NAME="${POSTGRES_CONTAINER_NAME:-arduino_postgres}"
DB_NAME="${POSTGRES_DB_NAME:-arduino_store}"
DB_USER="${POSTGRES_DB_USER:-arduino_user}"
FILE_NAME="$(basename "${BACKUP_FILE}")"

echo "Restaurando ${BACKUP_FILE} sobre ${DB_NAME} en ${CONTAINER_NAME}"
docker cp "${BACKUP_FILE}" "${CONTAINER_NAME}:/tmp/${FILE_NAME}"
docker exec "${CONTAINER_NAME}" sh -lc "pg_restore --clean --if-exists --no-owner -U \"${DB_USER}\" -d \"${DB_NAME}\" \"/tmp/${FILE_NAME}\""
docker exec "${CONTAINER_NAME}" rm -f "/tmp/${FILE_NAME}"

echo "Restore completado"
