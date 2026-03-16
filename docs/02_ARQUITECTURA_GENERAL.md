# 02 Arquitectura General

## Vista de alto nivel

El sistema se organiza como un monorepo simple con cuatro superficies y una base documental compartida:

- `backend/`
- `admin-app/`
- `storefront/`
- `landing/`
- `docs/`, `db/`, `AGENTS.md`, `PLAN_MAESTRO_ENTERPRISE.md`

La decision central fue evitar una arquitectura inflada. En lugar de microservicios o workspaces complejos, el proyecto usa:

- un backend monolitico modular
- dos SPAs Angular separadas por objetivo
- una landing Astro desacoplada del flujo transaccional
- una base PostgreSQL unica para el dominio principal

## Por que esta arquitectura tiene sentido aqui

Porque el negocio necesita varias superficies, pero no necesita complejidad enterprise artificial.

La prioridad fue:

- separar contextos de uso
- mantener contratos claros
- permitir crecimiento gradual
- dejar una base fuerte para V1 y V1.x

## Responsabilidad de cada superficie

### Backend

Es la fuente de verdad del dominio.

Controla:

- autenticacion y autorizacion
- reglas de negocio
- persistencia
- trazabilidad
- reportes y dashboard
- API admin y API storefront

### Admin app

Es la consola de operacion.

Sirve para:

- trabajar catalogo
- ver stock y movimientos
- registrar compras, pedidos, ventas y devoluciones
- consultar reportes y auditoria
- administrar usuarios y roles

### Storefront

Es la experiencia del comprador.

Sirve para:

- navegar catalogo publicado
- iniciar sesion con Google
- gestionar carrito y direcciones
- simular checkout y confirmar orden web
- revisar historial, detalle y tracking

### Landing

Es la capa comercial y de descubrimiento.

Sirve para:

- mostrar propuesta comercial
- atraer trafico organico
- ofrecer catalogo teaser
- derivar al storefront sin duplicar el flujo de compra

## Flujo de datos principal

1. `landing` y `storefront` consumen el catalogo publico del `backend`
2. `admin-app` consume la API administrativa del `backend`
3. `backend` persiste estado en PostgreSQL
4. `storefront` y `admin-app` no comparten logica de UI entre si; comparten dominio a traves del backend y la documentacion

## Patrones estructurales usados

### Backend

- modulos por feature
- capas `api / application / infrastructure`
- Prisma como capa de persistencia
- contratos API consistentes
- transacciones e idempotencia en puntos criticos

### Frontends

- rutas por feature
- servicios/facades para separar estado y orquestacion
- formularios reactivos donde hay validacion compleja
- componentes de pagina relativamente delgados en zonas criticas

## Decisiones clave que conviene recordar

- no hay pago online real en V1
- el storefront autenticado es `Google-only` por ahora
- la orden web es comercial, no fiscal
- la seguridad fuerte esta en backend; los frontends respetan contratos y guardas, pero no inventan reglas
- el repo prioriza claridad y estudio antes que abstraccion excesiva

## Que NO deberia cambiarse sin una razon fuerte

- partir el backend en microservicios
- unificar `admin-app` y `storefront` en una sola SPA
- mover reglas de dominio importantes al frontend
- introducir capas compartidas solo por moda

## Si quisieras recrearlo desde cero

El orden correcto seria:

1. dominio y reglas de negocio
2. modelo de datos y enums
3. backend modular con auth y contratos
4. admin app para operacion
5. storefront para comprador
6. landing comercial
7. pruebas, CI y runbooks

## Referencias utiles

- `docs/03_BACKEND_DOMINIO_Y_API.md`
- `docs/04_ADMIN_APP_OPERACION_Y_UX.md`
- `docs/05_STOREFRONT_Y_CHECKOUT.md`
- `docs/06_LANDING_Y_CAPA_COMERCIAL.md`
