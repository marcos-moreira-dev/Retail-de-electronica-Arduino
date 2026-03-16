![Logo ElectroMakers GYE](images/v1/logo.png)

# ElectroMakers GYE

![Landing principal](images/v1/landing_home.png)

ElectroMakers GYE es un proyecto full stack de tienda técnica de electrónica, Arduino y robótica que ya no se comporta como una maqueta aislada: integra operación administrativa, vitrina comercial, experiencia del comprador y una base documental pensada para estudio, continuidad y mantenimiento real.

No es solo un demo visual.
Es una referencia de producto para entender cómo conectar negocio, datos, backend, frontends y documentación dentro de un alcance V1 serio.

## Qué hace este repositorio

- Backend NestJS + Prisma + PostgreSQL para reglas de negocio, auth, inventario, pedidos, ventas y auditoría.
- Admin Angular para operación interna: catálogo, usuarios, productos, pedidos, ventas y stock.
- Storefront Angular para comprador web con login Google, carrito, checkout, órdenes y tracking.
- Landing Astro para presencia comercial, SEO y derivación a la tienda completa.
- Documentación canónica para estudiar el producto como “libro abierto”.

## Vista general por capa

### Base de datos

La base de datos sostiene catálogo, cuentas, pedidos, ventas, devoluciones, shipping, auditoría e inventario por movimientos.

Referencias clave:

- [Mapa de base de datos](db/docs/DATABASE.md)
- [Diccionario de datos enterprise](db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md)
- [Modelo conceptual del dominio](docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md)
- [Normalización y 3FN](docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md)

### Backend

Monolito modular con NestJS, Prisma y PostgreSQL.

Incluye:

- autenticación administrativa
- autenticación del comprador con Google
- trazabilidad y auditoría
- idempotencia en operaciones críticas
- contratos API consistentes
- dashboard y reportes operativos

Referencias:

- [Backend, dominio y API](docs/03_BACKEND_DOMINIO_Y_API.md)
- [Seguridad, sesiones y autorización](docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md)
- [Runbooks backend](backend/docs/01_BACKEND_INDICE_Y_MAPA_DOCUMENTAL.md)

### Admin app

Aplicación Angular orientada a operación interna.

Permite:

- administrar usuarios y roles
- operar catálogo y publicación
- revisar dashboard y alertas
- consultar ventas, pedidos, compras y stock

Referencia:

- [Admin app: operación y UX](docs/04_ADMIN_APP_OPERACION_Y_UX.md)

### Storefront

Aplicación Angular del comprador.

Permite:

- explorar catálogo publicado
- iniciar sesión con Google
- administrar direcciones
- usar carrito y checkout
- generar órdenes web
- revisar historial y tracking

Referencia:

- [Storefront y checkout](docs/05_STOREFRONT_Y_CHECKOUT.md)

### Landing

Landing Astro pensada para SEO, narrativa comercial y derivación a la tienda.

Referencia:

- [Landing y capa comercial](docs/06_LANDING_Y_CAPA_COMERCIAL.md)

## Galería visual del producto (V1)

Estas son capturas reales del estado actual del sistema.

### Admin - Login

![Admin login](images/v1/admin_login.png)

Entrada administrativa del sistema, enfocada en acceso operativo y control interno.

### Admin - Dashboard

![Admin dashboard](images/v1/admin_dashboard.png)

Panel principal con KPIs, alertas de stock y seguimiento comercial.

### Admin - Usuarios

![Admin usuarios](images/v1/admin_users.png)

Gestión de cuentas administrativas, roles y estado de acceso.

### Admin - Productos

![Admin productos](images/v1/admin_products.png)

Módulo central para operación del catálogo y publicación comercial.

### Storefront - Inicio

![Storefront inicio](images/v1/storefront_home.png)

Portada del comprador con acceso rápido a categorías, productos y cuenta.

### Storefront - Catálogo

![Storefront catálogo](images/v1/storefront_catalog.png)

Búsqueda, filtros y acceso a productos publicados.

### Storefront - Producto

![Storefront producto](images/v1/storefront_product.png)

Detalle del producto con variante activa, precio y CTA al carrito.

### Storefront - Carrito

![Storefront carrito](images/v1/storefront_cart.png)

Resumen editable de compra antes del checkout.

### Storefront - Checkout

![Storefront checkout](images/v1/storefront_checkout.png)

Flujo de simulación y confirmación de orden web.

### Storefront - Órdenes

![Storefront órdenes](images/v1/storefront_orders.png)

Historial del comprador con detalle y tracking.

### Storefront - Tracking

![Storefront tracking](images/v1/storefront_tracking.png)

Seguimiento operativo de la orden desde la cuenta del comprador.

### Landing - Catálogo destacado

![Landing catálogo](images/v1/landing_catalog.png)

Vitrina comercial resumida antes de pasar a la tienda completa.

### Landing - Contacto

![Landing contacto](images/v1/landing_contact.png)

Pantalla comercial para canales de atención, ubicación y horario.

## Documentación canónica

La ruta principal para estudiar y mantener el proyecto empieza en:

- [docs/00_INDICE_DE_ESTUDIO.md](docs/00_INDICE_DE_ESTUDIO.md)

Documentos principales:

- [01 Producto y alcance](docs/01_PRODUCTO_Y_ALCANCE.md)
- [02 Arquitectura general](docs/02_ARQUITECTURA_GENERAL.md)
- [03 Backend, dominio y API](docs/03_BACKEND_DOMINIO_Y_API.md)
- [04 Admin app, operación y UX](docs/04_ADMIN_APP_OPERACION_Y_UX.md)
- [05 Storefront y checkout](docs/05_STOREFRONT_Y_CHECKOUT.md)
- [06 Landing y capa comercial](docs/06_LANDING_Y_CAPA_COMERCIAL.md)
- [07 Base de datos y reglas de negocio](docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md)
- [08 Seguridad, sesiones y autorización](docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md)
- [09 Pruebas, CI y verificación](docs/09_PRUEBAS_CI_Y_VERIFICACION.md)
- [10 Operación local y runbooks](docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md)
- [11 Convenciones y documentación didáctica](docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md)
- [12 Pagos e integraciones externas](docs/12_PAGOS_E_INTEGRACIONES_EXTERNAS.md)
- [13 Cierre V1 y roadmap V1.x](docs/13_CIERRE_V1_Y_ROADMAP_V1X.md)
- [14 Manual de usuario final](docs/14_MANUAL_USUARIO_FINAL.md)
- [15 Modelo conceptual del dominio](docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md)
- [16 Normalización y diseño lógico 3FN](docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md)
- [17 Publicación en GitHub y Render](docs/17_PUBLICACION_GITHUB_Y_RENDER.md)
- [18 Generación de diagramas BD](docs/18_GENERACION_DE_DIAGRAMAS_BD.md)

## Arranque rápido

### Backend

```powershell
cd backend
Copy-Item .env.example .env -Force
Copy-Item .env.test.example .env.test -Force
docker compose up -d
npx.cmd prisma migrate deploy
npx.cmd prisma db seed
npm run start:dev
```

Notas:

- PostgreSQL del proyecto expone en `localhost:5433`
- credencial demo administrativa: `admin / admin123`
- si PostgreSQL o backend no están arriba, los logins del sistema fallarán aunque el frontend esté sano

### Frontends

```powershell
cd landing
npm run dev
```

```powershell
cd storefront
npm start -- --port 4200
```

```powershell
cd admin-app
npm start -- --port 4201
```

## Calidad y verificación

### Backend

```powershell
cd backend
npm run lint
npm run build
npm test
npm run test:integration
npm run test:e2e
```

### Admin app

```powershell
cd admin-app
npm run lint
npm run build
npm test -- --watch=false
```

### Storefront

```powershell
cd storefront
npm run lint
npm run build
npm test -- --watch=false
```

### Landing

```powershell
cd landing
npm run lint
npm run verify
```

## Seguridad y secretos

- `admin-app` no guarda contraseñas administrativas hasheadas ni en local storage; solo envía credenciales al backend
- el backend persiste y valida contraseñas del admin con `bcrypt`
- no publiques `.env` ni secretos reales en GitHub
- para Google login debes autorizar los origins reales en Google Cloud Console

## Publicación y despliegue

- guía de GitHub + Render: [docs/17_PUBLICACION_GITHUB_Y_RENDER.md](docs/17_PUBLICACION_GITHUB_Y_RENDER.md)
- plantilla inicial de Render: [render.yaml](render.yaml)
- variables de ejemplo para Render: [render.env.example](render.env.example)
- manual de usuario para cliente: [docs/14_MANUAL_USUARIO_FINAL.md](docs/14_MANUAL_USUARIO_FINAL.md)

## Licencia

Este repositorio usa copyleft fuerte: **GNU Affero General Public License v3.0**.

- [LICENSE](LICENSE)

## Aviso

Proyecto con fines didácticos, de portafolio técnico y de referencia de producto. Su valor principal está en mostrar un flujo completo y documentado de construcción de software realista.
