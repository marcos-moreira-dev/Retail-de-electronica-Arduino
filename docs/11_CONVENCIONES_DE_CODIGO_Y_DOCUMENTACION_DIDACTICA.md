# 11 Convenciones De Codigo Y Documentacion Didactica

## Objetivo

Este proyecto no solo debe funcionar. Tambien debe enseñar.

Por eso el codigo tiene dos metas al mismo tiempo:

- ser mantenible
- ser legible como material de estudio

## Convenciones generales

- claridad antes que ingenio
- modularidad antes que archivos gigantes
- tipos explicitos antes que `any`
- reglas de dominio en backend antes que atajos en UI
- pruebas donde el flujo o la regla lo justifiquen

## Convenciones de nombres

- archivos y carpetas: `kebab-case`
- clases y tipos: `PascalCase`
- variables y funciones: `camelCase`
- constantes globales: `SCREAMING_SNAKE_CASE`

## Convenciones de arquitectura

### Backend

- modulos claros
- capas `api / application / infrastructure`
- repositorios y servicios con responsabilidad definida
- errores normalizados

### Frontends

- paginas por feature
- facades donde la orquestacion crece
- servicios para estado compartido o integracion
- formularios reactivos cuando la validacion es importante

## Regla de calidad automatizada actual

- `backend` usa ESLint real
- `admin-app` y `storefront` exponen `npm run lint` como validacion estatica de TypeScript (`tsc --noEmit`)
- `landing` expone `npm run lint` apoyandose en `astro check`

Esto no pretende disfrazar herramientas: simplemente deja una rutina uniforme y util de calidad sin introducir dependencias extras innecesarias en esta etapa.

## Regla de microcopy

El texto visible en `admin-app` y `storefront` debe hablar desde el dominio, no desde la infraestructura.

Se permiten palabras como:

- cuenta
- compra
- pedido
- operacion
- catalogo

No se deben mostrar al usuario palabras como:

- backend
- API
- PostgreSQL
- seed
- `500`
- rutas de config o archivos internos

## Politica de comentarios didacticos

No se trata de comentar todo. Se trata de comentar lo no trivial.

### Si deberia tener comentario tipo Javadoc

- clases que coordinan flujo de negocio
- servicios con invariantes o precedencias
- codigo de seguridad y sesion
- piezas con transacciones, idempotencia o concurrencia
- integraciones como Google Identity

### No necesita comentario cosmetico

- DTOs obvios
- getters sencillos
- templates declarativos simples
- funciones triviales de formato

## Estrategia minima de documentacion en codigo

Para un cierre didactico serio conviene dejar, por archivo importante:

- 1 comentario de clase
- 1 o 2 comentarios de metodo donde haya reglas ocultas

Eso evita sobrecomentar y aun asi deja el sistema como "libro abierto".

## Archivos donde mas valor aporta comentar

- `backend/src/modules/dashboard/application/dashboard.service.ts`
- `backend/src/modules/reports/application/reports.service.ts`
- `backend/src/modules/storefront/application/storefront-checkout.service.ts`
- `backend/src/common/filters/http-exception.filter.ts`
- `admin-app/src/app/core/layout/admin-shell.component.ts`
- `admin-app/src/app/features/purchases/admin-purchase-detail-page.component.ts`
- `storefront/src/app/core/cart/storefront-cart.state.service.ts`
- `storefront/src/app/core/auth/google-identity.service.ts`

## Regla para seguir manteniendolo

Si agregas un flujo nuevo y despues de leer el metodo aun no queda claro:

- que protege
- que asume
- que efectos tiene
- por que esta hecho asi

entonces le falta documentacion.

## Complementos

- `AGENTS.md`
- `CONTRIBUTING.md`
- `PLAN_MAESTRO_ENTERPRISE.md`
