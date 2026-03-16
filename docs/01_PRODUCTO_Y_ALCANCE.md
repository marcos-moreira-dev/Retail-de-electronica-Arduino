# 01 Producto Y Alcance

## Que es este proyecto

`ElectroMakers GYE` es una plataforma full stack para una tienda de componentes Arduino, robotica y electronica.

No es solo una maqueta visual. Es un sistema pensado para estudiar como se construye, se endurece y se mantiene un producto con:

- backend transaccional real
- backoffice operativo
- storefront con cuenta, carrito y checkout no fiscal
- landing comercial separada

## Que problema resuelve

El negocio necesita operar cuatro frentes sin mezclar responsabilidades:

- catalogo y visibilidad publica
- inventario por movimientos, no por stock escrito a mano
- operacion administrativa de compras, pedidos, ventas, pagos y devoluciones
- canal web para comprador con cuenta, direcciones, carrito y orden web

## Superficies del sistema

- `backend`: API NestJS + Prisma + PostgreSQL
- `admin-app`: Angular para operacion interna
- `storefront`: Angular para comprador web autenticado con Google
- `landing`: Astro para presencia comercial y catalogo teaser

## Actores

### Internos

- `ADMIN`: gobierna catalogo, seguridad, usuarios, reportes y operacion completa
- `VENDEDOR`: opera pedidos, ventas, pagos y seguimiento comercial
- `BODEGA`: opera compras, recepcion y ajustes de inventario

### Externos

- `VISITANTE WEB`: navega catalogo publicado
- `COMPRADOR WEB`: inicia sesion con Google, mantiene carrito y genera orden web
- `CLIENTE`: compra en mostrador, web o canales como WhatsApp
- `PROVEEDOR`: abastece mercaderia

## Alcance real de V1

### Incluye

- CRUD operativo de categorias, productos, SKUs, clientes y proveedores
- `active` separado de `published`
- compras con recepcion y anulacion
- ventas con pagos y devoluciones
- pedidos con estados operativos y shipping
- inventario calculado por movimientos
- dashboard y reportes operativos base
- catalogo publico para landing/storefront
- login Google del comprador
- libreta de direcciones, carrito y checkout con simulacion previa
- generacion de orden web HTML/PDF no fiscal

### No incluye

- pagos online reales
- facturacion electronica
- contabilidad completa
- multi-bodega o multi-sucursal seria
- CRM avanzado
- microservicios, CQRS completo o complejidad por moda

## Reglas de negocio que gobiernan todo el proyecto

- el stock sale de `inventory_movements`
- una venta cerrada no se edita libremente; se corrige con devolucion
- un pedido nace como `BORRADOR` y luego sigue una transicion controlada
- `published` no significa lo mismo que `active`
- el storefront solo vende lo publicado y elegible comercialmente
- el checkout web no cobra; genera una orden comercial no fiscal

## Por que este repo sirve como proyecto didactico

Porque muestra el recorrido completo:

- levantar el dominio
- modelar la base de datos
- construir API y seguridad
- separar frontends por responsabilidad
- documentar decisiones reales
- probar y operar el sistema

## Que debes sacar de aqui

Si estudias esta base con calma, deberias terminar con criterio para:

- recrear un backend modular con NestJS
- diseñar un admin Angular enfocado en operacion
- construir un storefront con auth, carrito y checkout
- separar landing comercial y aplicacion transaccional
- mantener documentacion y codigo con disciplina

## Documento que complementa este alcance

- `PLAN_MAESTRO_ENTERPRISE.md`
- `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
- `db/docs/DATABASE.md`
