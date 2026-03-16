# 07 Base De Datos Y Reglas De Negocio

## Papel de la base de datos en el proyecto

La base no es un detalle tecnico secundario. Aqui vive la forma concreta del dominio.

El backend protege las reglas, pero PostgreSQL + Prisma guardan el estado que las hace posibles.

## Regla maestra del modelo

### Stock por movimientos

No existe una tabla de stock fija como fuente de verdad.

El stock se calcula desde `inventory_movements`.

Eso obliga a pensar bien:

- entradas por compra
- salidas por venta
- devoluciones
- ajustes manuales

## Otras reglas estructurales importantes

- `active` y `published` son cosas distintas
- una venta cerrada no se corrige editandola arbitrariamente
- una devolucion se apoya en una venta real
- el pedido y la venta no son lo mismo
- la cuenta web del comprador no es un usuario admin

## Entidades que debes tener claras

- `roles`, `users`
- `categories`, `products`, `skus`
- `customers`, `customer_accounts`, `customer_addresses`
- `suppliers`, `purchases`
- `orders`, `sales`, `payments`, `returns`
- `inventory_movements`
- `audit_logs`
- `shopping_carts`, `shopping_cart_items`

## Enums que gobiernan el dominio

- `RoleName`
- `SaleStatus`
- `PurchaseStatus`
- `OrderStatus`
- `OrderChannel`
- `PaymentMethod`
- `MovementType`
- `ReturnReasonCode`
- `ReturnCondition`
- `ShippingType`
- `ShippingStatus`

## Sensibilidad del dato

Los datos no tienen el mismo riesgo.

Especial cuidado con:

- cuentas del comprador
- direcciones
- correos y telefonos
- sesiones y secretos
- auditoria con contexto operativo

## Que aprender aqui si quisieras recrearlo

- como modelar un ecommerce simple sin sobrediseño
- como separar catalogo, operacion, auth y storefront
- como escribir reglas de negocio que sobreviven al tiempo
- como pensar en sensibilidad y fuente de verdad del dato

## Fuentes de verdad que vale la pena leer

- `backend/prisma/schema.prisma`
- `db/docs/DATABASE.md`
- `db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md`

## Regla de mantenimiento

Si cambias una entidad, estado o flujo del dominio, el cambio no esta completo hasta que queden alineados:

- `schema.prisma`
- el backend
- las pruebas
- la documentacion relevante
