# 09 Pruebas CI Y Verificacion

## Objetivo

Esta capa existe para responder dos preguntas:

- como se valida el sistema hoy
- que tan confiable es cambiarlo mañana

## Estrategia de calidad por superficie

### Backend

- build
- unit tests
- integration tests
- e2e tests
- validacion Prisma y OpenAPI

### Admin app

- build
- tests de componentes, auth y modulos clave

### Storefront

- build
- tests de auth, estado, componentes y checkout

### Landing

- build
- `astro check`
- smoke test post-build

## Workflow CI actual

Existe un workflow raiz en:

- `.github/workflows/monorepo-ci.yml`

Ese workflow ya valida:

- calidad backend
- integracion backend con PostgreSQL en CI
- build y pruebas de `admin-app`, `storefront` y `landing`

## Comandos base de verificacion local

### Backend

```bash
cd backend
npm run build
npm test
npm run test:integration
npm run test:e2e
```

### Admin app

```bash
cd admin-app
npm run build
npm test -- --watch=false
```

### Storefront

```bash
cd storefront
npm run build
npm test -- --watch=false
```

### Landing

```bash
cd landing
npm run verify
```

## Verificacion funcional manual que si tiene sentido

- login admin
- dashboard y modulos operativos del admin
- catalogo y detalle publico del storefront
- cuenta, carrito, checkout, ordenes y tracking con sesion activa
- QA visual final de `landing`

## Checklist manual de CTAs y botones criticos

### Admin app

- login: `Entrar al dashboard`
- shell: navegacion lateral por modulos y `Salir`
- usuarios: `Aplicar filtros`, `Limpiar filtros`, `Editar`, `Activar acceso` / `Desactivar acceso`
- productos: `Aplicar filtros`, `Editar`, `Activar producto` / `Desactivar producto`, `Publicar en catalogo` / `Ocultar en catalogo`
- detalles operativos: `Guardar estado`, `Volver`, acciones de shipping y lectura de mensajes operativos

### Storefront

- home: `Explorar catálogo`, `Entrar a mi cuenta`, `Ver detalle`
- catalogo: filtros, chips por categoria, paginacion y `Ver detalle`
- producto: seleccion de variante, `Agregar al carrito`, `Volver al catalogo`
- carrito: `-`, `+`, `Eliminar`, `Continuar al checkout`, `Vaciar`
- checkout: `Simular checkout`, `Confirmar orden`, `Gestionar direcciones`, descargas HTML/PDF
- ordenes: `Detalle`, `Tracking`, paginacion
- tracking: `Volver al detalle`, `Ver historial`

### Landing

- header: navegacion principal, selector de idioma, `Entrar a la tienda`
- home: CTA principal, CTA secundaria y enlaces de categoria/producto
- catalogo: CTA a tienda, atajos por categoria, `Ver detalle`
- contacto: `Entrar a la tienda`, `Ver catalogo`
- detalle de producto: `Entrar a la tienda`, `Volver al catalogo`

## Hallazgos importantes corregidos durante la verificacion manual

- `admin-app` filtrando usuarios por texto podia devolver error interno; se corrigio la busqueda backend para no tratar cualquier texto como si fuera un `RoleName` valido
- `admin-app` y `storefront` quedaron apuntando a `127.0.0.1:3000` en sus proxies para evitar `ECONNREFUSED ::1:3000`
- `storefront` ya no expone rutas internas de archivos cuando falta una imagen; los placeholders ahora usan copy de negocio
- `landing` y `storefront` ajustaron copy visible para no hablar como infraestructura ni como maqueta tecnica

## Punto que aun no se cierra 100% por automatizacion

- smoke completo `Google login -> checkout -> orden -> tracking`

La limitacion no es del dominio sino del popup externo de Google en contexto automatizado.

## Como interpretar el estado actual

- el proyecto ya tiene calidad suficiente para V1 seria
- el mayor hueco restante no es de pruebas unitarias, sino de smoke manual autenticado final y cierre visual de `landing`

## Regla de mantenimiento

Si tocas una superficie, deberias validar al menos:

- build de esa superficie
- pruebas de esa superficie
- si cambias contrato o dominio: backend + frontend consumidor

## Complementos

- `CONTRIBUTING.md`
- `docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md`
- `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
