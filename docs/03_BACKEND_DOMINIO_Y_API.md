# 03 Backend Dominio Y API

## Rol del backend

El backend es el nucleo del sistema. Toda regla importante vive aqui, no en los frontends.

Su responsabilidad es:

- proteger la integridad del dominio
- persistir datos consistentes
- exponer contratos admin y storefront
- auditar y endurecer flujos sensibles

## Stack y estructura

- NestJS
- Prisma
- PostgreSQL
- modulos por feature
- capas `api`, `application`, `infrastructure` donde aplica

## Modulos principales

- `auth`
- `users`, `roles`, `audit`
- `catalog`, `inventory`, `purchases`, `orders`, `sales`, `shipping`, `returns`
- `reports`, `dashboard`
- `storefront`

## Reglas que el backend protege

- el stock se calcula por movimientos
- una venta cerrada no se reabre arbitrariamente
- los pedidos siguen transiciones permitidas
- shipping depende del tipo `ENVIO` o `RETIRO`
- el storefront solo ve productos publicados
- el checkout web valida elegibilidad antes de confirmar la orden

## Auth y sesiones

### Admin

- login tradicional con usuario y contrasena
- sesion por cookie `HttpOnly`
- lectura de `me` para rehidratar sesion
- RBAC por rol administrativo

### Storefront

- login con Google Identity Services
- cuenta de comprador separada del auth admin
- cookie `HttpOnly` para sesion web
- perfil, direcciones, carrito y ordenes bajo el contexto del comprador

## Contrato API

El backend usa envelopes consistentes.

En exito:

- `ok: true`
- `data`

En error:

- `ok: false`
- `errorCode`
- `message`
- `path`
- `timestamp`
- `requestId` cuando aplica

## Operaciones criticas ya endurecidas

- login con manejo consistente de errores
- cookies y chequeo de origen para escrituras autenticadas por cookie
- idempotencia en mutaciones criticas
- transacciones en operaciones con impacto de stock y cierre comercial
- OpenAPI exportado para contrato visible

## Que conviene estudiar para aprender backend de producto

### Flujo transaccional

- compras y recepcion
- ventas y pagos
- pedidos, shipping y devoluciones
- checkout web y generacion de orden

### Seguridad realista

- cookies `HttpOnly`
- CSRF por `Origin` conocido
- CORS controlado
- sesion admin y storefront separadas

### Analitica operativa

- dashboard
- reportes
- auditoria

## Como extenderlo sin romperlo

1. modelar la regla primero en dominio y datos
2. definir contrato API claro
3. implementar en capa `application` y `infrastructure`
4. agregar pruebas antes de exponerlo al frontend
5. documentar decisiones no obvias

## Artefactos de referencia que vale la pena conservar

- `backend/docs/openapi/README.md`
- `backend/docs/openapi/arduino-store-api.v1.json`
- `backend/docs/runbooks/*.md`

## Archivos del codigo que mas enseñan

- `backend/src/modules/orders/application/orders.service.ts`
- `backend/src/modules/storefront/application/storefront-checkout.service.ts`
- `backend/src/modules/storefront/infrastructure/storefront-order.repository.ts`
- `backend/src/common/filters/http-exception.filter.ts`
- `backend/src/modules/sales/infrastructure/sales.repository.ts`

## Complementos

- `docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md`
- `docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md`
- `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
