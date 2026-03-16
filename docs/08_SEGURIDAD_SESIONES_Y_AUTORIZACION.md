# 08 Seguridad Sesiones Y Autorizacion

## Baseline de seguridad del proyecto

La seguridad de esta V1 no intenta parecer enterprise total, pero tampoco es decorativa.

El baseline actual ya protege riesgos reales de un producto web con admin y storefront.

## Pilares actuales

- cookies `HttpOnly`
- politicas de CORS conocidas
- validacion de `Origin` para escrituras autenticadas por cookie
- sesiones admin y storefront separadas
- RBAC para el admin
- idempotencia en mutaciones criticas
- rate limiting en login admin
- contrasenas administrativas persistidas como hash `bcrypt`, nunca como texto plano

## Dos contextos de auth distintos

### Admin

- usuario y contrasena
- rol administrativo
- acceso a modulos operativos

### Storefront

- identidad Google del comprador
- perfil y direccion del cliente web
- carrito, checkout y ordenes del comprador

No deben mezclarse.

## Principios de seguridad que conviene aprender aqui

- la UI no reemplaza la seguridad del backend
- la cookie `HttpOnly` reduce exfiltracion por JavaScript
- el chequeo de origen agrega defensa CSRF sin meter complejidad innecesaria
- la idempotencia evita duplicados por reintentos o doble click
- los mensajes visibles al usuario no deben filtrar infraestructura

## Secretos y configuracion sensible

Nunca deben versionarse secretos reales.

Revisar siempre:

- `backend/.env`
- configuracion de Google para storefront
- variables usadas en CI

## Riesgos que siguen vivos si operas mal el entorno

- backend apagado o base no disponible
- credenciales mal rotadas
- pruebas manuales con datos sensibles reales
- relajar CORS/CSRF sin entender por que existen

## Documentos complementarios

- `SECURITY.md`
- `backend/docs/runbooks/01_LOGIN_FALLA.md`
- `backend/docs/runbooks/02_PRISMA_NO_VALIDA_DATABASE_URL.md`
- `backend/docs/33_BACKEND_COOKIES_CSRF_CORS_EXPLICADO_PARA_NO_ESPECIALISTAS.md`

## Regla de copy visible

Los detalles de infraestructura, secretos o base de datos pertenecen a:

- logs
- runbooks
- documentacion tecnica

No pertenecen a mensajes visibles del `admin-app` ni del `storefront`.
