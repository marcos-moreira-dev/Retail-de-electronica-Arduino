# Runbook 01 - Login falla

## Sintoma

- `POST /auth/login` devuelve `401`, `500` o no responde como se espera

## Revisar primero

1. `requestId`
2. variables `JWT_SECRET` y `DATABASE_URL`
3. usuario activo en `users`
4. hash y `username`

## Diagnostico rapido

- si falla validacion: revisar payload
- si falla auth: revisar usuario, password y estado `active`
- si falla infraestructura: revisar BD y arranque del backend

## Verificacion minima

- `POST /auth/login`
- `GET /auth/me`
- revisar logs por `requestId`
