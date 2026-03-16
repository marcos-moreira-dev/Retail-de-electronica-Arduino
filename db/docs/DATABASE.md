# Base de datos (V1) - PostgreSQL + Prisma

Resumen ejecutivo del modelo de datos vigente, sus reglas operativas y el mapa
de artefactos SQL/Prisma del proyecto.

## Ubicacion correcta de la documentacion

- negocio y levantamiento funcional: `docs/`
- documentacion tecnica del backend: `backend/docs/`
- documentacion y SQL de base de datos: `db/`

## Fuente de verdad

La base de datos se gobierna con este orden:

1. `backend/prisma/schema.prisma`
2. `backend/prisma/migrations/`
3. `db/sql/database/db.sql`
4. `db/sql/views/`
5. `db/sql/reports/`

Interpretacion:

- `schema.prisma` define el modelo representable por Prisma
- `migrations/` es la historia versionada y aplicable por ambiente
- `db.sql` es el snapshot canónico generado desde el esquema
- `views/` y `reports/` son SQL operativos de apoyo, no la fuente primaria

## Motor

- PostgreSQL
- Prisma

## Principios del modelo

### 1. Inventario por movimientos

No existe una tabla de stock fijo como verdad absoluta.

El stock real se calcula desde `inventory_movements` con `type`:

- `ENTRADA`
- `SALIDA`
- `DEVOLUCION`
- `AJUSTE`

Nota importante:

- `inventory_movements.quantity` no es signed por diseno
- el signo operativo se interpreta desde `type`

### 2. Soft delete operativo

Se usa `active=false` en:

- users
- categories
- products
- skus
- customers
- suppliers

### 3. Publicacion separada de operacion

El catalogo distingue:

- `active`: estado interno
- `published`: visibilidad publica para landing y ecommerce

Aplica en:

- categories
- products
- skus

### 4. Cierres irreversibles

- una venta `CERRADA` no se reabre
- una compra `RECIBIDA` no vuelve a `REGISTRADA`
- un pedido sigue transiciones controladas de estado

## Entidades principales

### Seguridad

- roles
- users

### Catalogo

- categories
- products
- skus

### Personas de negocio

- customers
- customer_accounts
- customer_addresses
- suppliers

### Operacion

- purchases + purchase_items
- sales + sale_items + payments
- shopping_carts + shopping_cart_items
- orders + order_items + shipping
- returns + return_items
- inventory_movements
- audit_logs

## Campos utiles para trazabilidad y dashboard

- `skus.minStock`
- `categories.published`
- `products.published`
- `skus.published`
- `purchases.receivedAt`
- `sales.closedAt`
- `orders.confirmedAt`
- `orders.publicCode`
- `orders.checkoutPlacedAt`
- `orders.packedAt`
- `orders.shippedAt`
- `orders.deliveredAt`
- `orders.cancelledAt`
- `shipping.contactEmail`
- `shipping.estimatedDeliveryLabel`
- `shipping.estimatedMinHours`
- `shipping.estimatedMaxHours`
- `customer_addresses.preferred`
- `customer_addresses.reference`
- `returns.reasonCode`
- `inventory_movements.reasonCode`
- `inventory_movements.createdById`
- `audit_logs.requestId`
- `audit_logs.userId`
- `audit_logs.module`
- `audit_logs.action`

## Relaciones operativas clave

- `Sale -> InventoryMovement`
- `Purchase -> InventoryMovement`
- `ProductReturn -> InventoryMovement`
- `Customer -> CustomerAccount -> ShoppingCart -> ShoppingCartItem`
- `Customer -> CustomerAddress`
- `InventoryMovement -> User` via `createdById`
- `Order -> Sale` como relacion 1 a 1 opcional
- `AuditLog -> User` via `userId`

## Preguntas que la base ya puede responder

- que SKUs estan por debajo del minimo
- quien hizo un ajuste de inventario
- cuando se recibio una compra
- cuando se cerro una venta
- cuanto tiempo tarda un pedido en cambiar de estado
- cuales motivos de devolucion son mas frecuentes
- que productos publicados estan listos para storefront
- que comprador web autentico una orden `WEB`
- que carrito activo tiene hoy un comprador autenticado
- que direccion preferida usa hoy un comprador autenticado
- que acciones sensibles ocurrrieron sobre una entidad y con que `requestId`

## Indices operativos vigentes

- `categories(active, published)`
- `products(categoryId)`
- `products(categoryId, active, published)`
- `skus(productId)`
- `skus(productId, active, published)`
- `purchases(supplierId)`
- `purchases(createdById)`
- `orders(customerId)`
- `orders(status)`
- `orders(channel, status, createdAt)`
- `orders(channel, createdAt)`
- `sales(customerId)`
- `sales(createdById)`
- `sales(status)`
- `sales(status, closedAt)`
- `customer_accounts(email)`
- `customer_addresses(customerId, active)`
- `customer_addresses(customerId, preferred, active)`
- `shopping_cart_items(skuId)`
- `inventory_movements(skuId, createdAt)`
- `inventory_movements(type, createdAt)`
- `inventory_movements(createdById, createdAt)`
- `audit_logs(module, createdAt)`
- `audit_logs(action, createdAt)`
- `audit_logs(entityType, entityId, createdAt)`
- `audit_logs(userId, createdAt)`
- `audit_logs(requestId)`

## Artefactos SQL actuales

### Snapshot de esquema

- `db/sql/database/db.sql`

Se genera desde `backend/prisma/schema.prisma` con:

```bash
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > ..\\db\\sql\\database\\db.sql
```

### Vistas

- `db/sql/views/v_sales_summary.sql`

### Consultas operativas

- `db/sql/reports/sales_daily.sql`
- `db/sql/reports/sales_summary.sql`
- `db/sql/reports/top_products.sql`
- `db/sql/reports/low_stock.sql`
- `db/sql/reports/top_customers.sql`
- `db/sql/reports/pending_orders.sql`

## Migraciones activas

- `backend/prisma/migrations/20260305_repair_transaccional_core/migration.sql`
- `backend/prisma/migrations/20260306_catalog_publication_storefront/migration.sql`
- `backend/prisma/migrations/20260306_bd_index_alignment/migration.sql`
- `backend/prisma/migrations/20260306_add_audit_logs/migration.sql`
- `backend/prisma/migrations/20260306_storefront_customer_auth_cart_orders/migration.sql`
- `backend/prisma/migrations/20260306_storefront_customer_addresses/migration.sql`

## Trabajo diario recomendado

1. cambiar `backend/prisma/schema.prisma`
2. agregar migracion incremental en `backend/prisma/migrations/`
3. regenerar `db/sql/database/db.sql`
4. alinear `db/sql/views/` y `db/sql/reports/` si cambia la semantica
5. validar con `npx prisma validate`

## Documento complementario

La disciplina completa de cambios y consistencia esta en:

- `db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md`
- `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
- `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`

## Entregables actuales de analisis y diseno

La secuencia recomendada hoy es:

- `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
- futuro diagrama conceptual en Mermaid
- `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`
- diagrama logico final extraido desde PostgreSQL/pgAdmin cuando toque esa fase
