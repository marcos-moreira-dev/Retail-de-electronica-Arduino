# OpenAPI versionado

## Artefacto principal

- `arduino-store-api.v1.json`

## Como se genera

Desde `backend/`:

```bash
npm run openapi:export
```

## Fuente de verdad

El artefacto se genera desde el mismo Nest app que expone Swagger en runtime.

Eso significa que la fuente real del contrato sigue siendo:

- controladores
- DTOs
- decoradores Swagger
- `backend/src/app.setup.ts`

El JSON exportado sirve como contrato versionado y portable para:

- revisar cambios de API
- comparar versiones
- generar clientes tipados en el futuro
- documentar integraciones sin depender de levantar el backend
