# 06 ROTACION SECRETOS Y VARIABLES POR ENTORNO

- Ambito: backend NestJS + Prisma

## Cuando usarlo

- cambio de `JWT_SECRET`
- cambio de credenciales PostgreSQL
- separacion de `development`, `stage` y `production`

## Variables criticas

- `DATABASE_URL`
- `TEST_DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `AUTH_LOGIN_MAX_ATTEMPTS`
- `AUTH_LOGIN_WINDOW_MS`
- `AUTH_LOGIN_BLOCK_MS`
- `CORS_ALLOWED_ORIGINS`

## Regla

- no versionar secretos reales
- no reutilizar el mismo `JWT_SECRET` entre ambientes
- no cambiar secretos sin ventana controlada
- usar `.env.stage.example` y `.env.production.example` solo como plantilla

## Procedimiento minimo

1. preparar nuevo valor en el secret store o entorno destino
2. actualizar variable en stage
3. validar `build`, arranque y login
4. desplegar produccion con ventana controlada
5. verificar acceso admin, auditoria y jobs criticos
6. retirar el secreto viejo si ya no hay rollback abierto

## Nota sobre JWT

Si cambia `JWT_SECRET`, las sesiones existentes quedan invalidas.

En esta V1 eso es aceptable porque la sesion admin es de `relogin` explicito.
