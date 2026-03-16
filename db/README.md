# DB

Artefactos de base de datos del proyecto.

## Gobernanza activa

- `docs/`: documentacion tecnica activa de modelo, migraciones y consistencia
- `sql/database/`: snapshot canonico del esquema actual
- `sql/views/`: vistas SQL operativas
- `sql/reports/`: consultas SQL de apoyo para reportes

Incluye tambien trazabilidad operativa minima via `audit_logs` cuando el
backend lo requiera.

## Entregables versionados

- `V1/docs/`: insumos de analisis y modelado conceptual
- `V2/docs/`: informe de normalizacion y paquete de entrega 3FN

## Relacion con backend

La historia aplicable por ambiente sigue en `backend/prisma/migrations/`.
El modelo fuente de verdad sigue en `backend/prisma/schema.prisma`.
