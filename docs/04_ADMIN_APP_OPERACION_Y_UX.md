# 04 Admin App Operacion Y UX

## Para que existe

`admin-app` no es una version interna del storefront. Es una consola de operacion.

Su trabajo es ayudar a que una persona del negocio pueda:

- administrar catalogo
- revisar stock y movimientos
- registrar compras y ventas
- atender pedidos y shipping
- consultar auditoria y reportes
- gestionar usuarios y roles

## Tono correcto del producto

Debe sonar:

- sobrio
- operativo
- claro
- directo

No debe sonar:

- tecnico
- experimental
- lleno de infraestructura web
- como una demo de componentes

## Modulos principales

- dashboard
- catalogo
- maestros
- inventario
- compras
- pedidos
- logistica
- ventas
- reportes
- auditoria
- seguridad

## Patrones usados en el frontend admin

- `shell` comun con navegacion filtrada por rol
- guardas de auth y rol
- cliente API central
- feature pages por dominio
- facades en flujos complejos para adelgazar componentes grandes

## Donde se ve mejor el patron de desacople

- `admin-order-detail-flow.facade.ts`
- `admin-sale-detail-flow.facade.ts`
- servicios de sesion y auth

La idea es que la pagina quede mas enfocada en UI y coordinacion, mientras la orquestacion y el armado de comandos viven fuera.

## Criterios UX que gobiernan el admin

- lenguaje de operacion, no de infraestructura
- feedback claro de carga, error y exito
- formularios que protejan al usuario de errores de captura
- visibilidad de estados operativos
- navegacion rapida a modulos frecuentes

## Deuda menor que aun puede pulirse

- algunos labels internos del shell todavia suenan poco comerciales
- ciertos `empty states` y fallbacks pueden sonar mas operativos
- hay espacio para micro-polish en auditoria, reportes y login

Nada de eso bloquea V1, pero si mejora la sensacion de producto cerrado.

## Que aprender aqui si quisieras recrearlo

- como separar un backoffice de una app de cliente
- como usar Angular para operacion en vez de marketing
- como filtrar navegacion por rol
- como diseñar formularios y listados con foco operativo
- como desacoplar logica de pagina con facades

## Que no deberias hacer al extenderlo

- mezclar copy tecnico en mensajes visibles
- duplicar reglas del backend en la UI por comodidad
- inflar el shell con widgets sin valor operacional
- dejar componentes enormes crecer sin extraer estado/orquestacion

## Rutas del repo que conviene estudiar

- `admin-app/src/app/core/`
- `admin-app/src/app/features/orders/`
- `admin-app/src/app/features/sales/`
- `admin-app/src/app/features/purchases/`
- `admin-app/src/app/features/security/`

## Complementos

- `docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md`
- `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
