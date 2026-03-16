# 01 Backend Indice Y Mapa Documental

## Proposito

Este archivo es el punto de entrada minimo de la documentacion tecnica especifica del backend.

La narrativa principal del proyecto ya vive en `docs/00..13`. Esta carpeta `backend/docs/` queda como anexo tecnico util, no como segunda biblioteca paralela.

## Que deberias leer primero

1. `../../docs/00_INDICE_DE_ESTUDIO.md`
2. `../../docs/03_BACKEND_DOMINIO_Y_API.md`
3. `../../docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md`
4. `../../docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md`
5. `../../docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md`

## Que se conserva aqui por valor tecnico real

### Contrato API

- `openapi/README.md`
- `openapi/arduino-store-api.v1.json`

### Seguridad explicada con mas detalle

- `33_BACKEND_COOKIES_CSRF_CORS_EXPLICADO_PARA_NO_ESPECIALISTAS.md`
- `35_OPENAPI_Y_CONTRATOS_VERSIONADOS_EXPLICADO_PARA_NO_ESPECIALISTAS.md`

### Runbooks operativos

- `runbooks/01_LOGIN_FALLA.md`
- `runbooks/02_PRISMA_NO_VALIDA_DATABASE_URL.md`
- `runbooks/03_STOREFRONT_SIN_CATALOGO_PUBLICADO.md`
- `runbooks/04_STOCK_NO_CUADRA.md`
- `runbooks/05_BACKUP_Y_RESTORE_POSTGRES.md`
- `runbooks/06_ROTACION_SECRETOS_Y_VARIABLES_POR_ENTORNO.md`
- `runbooks/07_BACKUP_PROGRAMADO_WINDOWS_Y_LINUX.md`
- `runbooks/08_STOREFRONT_GOOGLE_ORIGIN_MISMATCH.md`

## Regla de consistencia

Si algun documento local del backend contradice la ruta canonica `docs/00..13`, la ruta canonica manda y el backend debe realinearse o documentar la excepcion de forma explicita.
