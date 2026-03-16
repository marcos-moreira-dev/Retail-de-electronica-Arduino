# 10 Operacion Local Y Runbooks

## Objetivo

Este documento existe para que puedas levantar, diagnosticar y mantener el proyecto sin depender de recuerdos sueltos.

## Orden correcto de arranque local

### Backend

```bash
cd backend
docker compose up -d
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

### Frontends

```bash
cd admin-app
npm start -- --port 4201
```

```bash
cd storefront
npm start -- --port 4200
```

```bash
cd landing
npm run dev
```

## Puertos y referencias que debes recordar

- `backend`: `3000`
- `storefront`: `4200`
- `admin-app`: `4201`
- `landing`: `4321` en pruebas locales tipicas
- PostgreSQL del proyecto: `5433`

## Credenciales y datos demo

- admin demo: `admin / admin123`
- el storefront depende de Google login configurado
- el seed demo carga datos operativos suficientes para recorrer compras, pedidos, ventas y ordenes web

## Fallas mas comunes

### El login parece roto

Revisar primero:

1. si PostgreSQL esta realmente arriba en `5433`
2. si el backend logro arrancar
3. si corriste migraciones y seed

### El backend no sube

Revisar primero:

1. `backend/.env`
2. `DATABASE_URL`
3. Docker Desktop o la base local del proyecto
4. `backend/tmp-backend-dev.err.log` si existe

### El admin o storefront muestran `ECONNREFUSED ::1:3000`

Eso normalmente significa una de estas dos cosas:

1. el backend no esta corriendo en `3000`
2. el proxy del frontend intento resolver `localhost` por IPv6 (`::1`) mientras el backend estaba disponible solo por IPv4

En este repo los proxies locales ya apuntan a `127.0.0.1:3000` para evitar esa ambiguedad.

### El storefront no deja iniciar sesion con Google

Revisar primero:

1. configuracion del Client ID
2. backend levantado
3. entorno del navegador
4. si Google muestra `origin_mismatch`, registrar `http://localhost:4200` y `http://127.0.0.1:4200` como `Authorized JavaScript origins` en el mismo OAuth Client usado por el proyecto

## Runbooks que vale la pena conservar

- `backend/docs/runbooks/01_LOGIN_FALLA.md`
- `backend/docs/runbooks/02_PRISMA_NO_VALIDA_DATABASE_URL.md`
- `backend/docs/runbooks/03_STOREFRONT_SIN_CATALOGO_PUBLICADO.md`
- `backend/docs/runbooks/04_STOCK_NO_CUADRA.md`
- `backend/docs/runbooks/05_BACKUP_Y_RESTORE_POSTGRES.md`
- `backend/docs/runbooks/06_ROTACION_SECRETOS_Y_VARIABLES_POR_ENTORNO.md`
- `backend/docs/runbooks/07_BACKUP_PROGRAMADO_WINDOWS_Y_LINUX.md`
- `backend/docs/runbooks/08_STOREFRONT_GOOGLE_ORIGIN_MISMATCH.md`

## Regla de operacion sana

Cuando una falla parece de UI, revisa siempre antes:

- proceso backend
- base de datos
- migraciones
- seed demo
- logs

Muchos "errores del frontend" en este tipo de proyecto son en realidad errores de entorno local.

## Complementos

- `README.md`
- `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
- `SECURITY.md`
