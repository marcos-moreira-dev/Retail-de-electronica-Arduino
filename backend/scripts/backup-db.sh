#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${POSTGRES_CONTAINER_NAME:-arduino_postgres}"
DB_NAME="${POSTGRES_DB_NAME:-arduino_store}"
DB_USER="${POSTGRES_DB_USER:-arduino_user}"
OUTPUT_DIR="${BACKUP_OUTPUT_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
FILE_NAME="${DB_NAME}_${TIMESTAMP}.dump"

mkdir -p "${OUTPUT_DIR}"

echo "Generando backup ${FILE_NAME} desde ${CONTAINER_NAME}"
docker exec "${CONTAINER_NAME}" sh -lc "pg_dump -U \"${DB_USER}\" -d \"${DB_NAME}\" -Fc -f \"/tmp/${FILE_NAME}\""
docker cp "${CONTAINER_NAME}:/tmp/${FILE_NAME}" "${OUTPUT_DIR}/${FILE_NAME}"
docker exec "${CONTAINER_NAME}" rm -f "/tmp/${FILE_NAME}"

echo "Backup listo en ${OUTPUT_DIR}/${FILE_NAME}"
