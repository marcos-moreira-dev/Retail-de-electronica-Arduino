# Diccionario de datos enterprise - explicativo y operativo

## 1. Para que sirve este documento

Este documento sube el nivel desde un resumen de tablas a un diccionario de datos mas util para:

- entender el dominio
- estudiar la base
- alinear backend, frontend y reportes
- saber que tablas contienen datos sensibles
- ubicar la fuente de verdad de cada proceso

No reemplaza al `schema.prisma`, pero si lo vuelve mas legible para humanos.

Complementa a:

- `db/docs/DATABASE.md`
- `backend/prisma/schema.prisma`

---

## 2. Como leer este diccionario

Cada entidad importante indica:

- nombre tecnico
- nombre de negocio
- bounded context
- para que sirve
- campos clave
- quien escribe el dato
- quien consume el dato
- nivel de sensibilidad
- notas operativas

Niveles de sensibilidad usados aqui:

- `bajo`: no contiene PII ni secretos
- `medio`: puede afectar operacion o trazabilidad
- `alto`: contiene PII o datos de sesion/autenticacion

---

## 3. Reglas maestras del modelo

### Stock

El stock no vive en una tabla "stock" fija.

Se calcula desde `inventory_movements`.

Eso significa:

- `ENTRADA` suma
- `SALIDA` resta
- `DEVOLUCION` suma
- `AJUSTE` depende del signo de negocio y del movimiento registrado

### Soft delete operativo

Muchas tablas usan `active` en lugar de borrado fisico.

### Publicacion separada de operacion

`active` y `published` no significan lo mismo.

- `active` = usable internamente
- `published` = visible al canal publico

### Idempotencia

Varias mutaciones sensibles ya guardan `requestKey` o `checkoutRequestKey` para deduplicar reintentos.

---

## 4. Catalogo corto de enums clave

## Seguridad

- `RoleName`: `ADMIN`, `VENDEDOR`, `BODEGA`

## Comercial y operacion

- `SaleStatus`: `ABIERTA`, `CERRADA`
- `PurchaseStatus`: `REGISTRADA`, `RECIBIDA`, `ANULADA`
- `OrderStatus`: `BORRADOR`, `CONFIRMADO`, `EMPACADO`, `ENVIADO`, `ENTREGADO`, `CANCELADO`
- `OrderChannel`: `WHATSAPP`, `MOSTRADOR`, `WEB`
- `PaymentMethod`: `EFECTIVO`, `TRANSFERENCIA`, `TARJETA`

## Inventario y postventa

- `MovementType`: `ENTRADA`, `SALIDA`, `AJUSTE`, `DEVOLUCION`
- `InventoryReasonCode`: `RECEPCION_COMPRA`, `CIERRE_VENTA`, `AJUSTE_MANUAL`, `DEVOLUCION_CLIENTE`, `OTRO`
- `ReturnReasonCode`: `FALLA_TECNICA`, `ERROR_DESPACHO`, `INCOMPATIBILIDAD`, `CAMBIO_DECISION`, `OTRO`
- `ReturnCondition`: `NUEVO`, `USADO`, `DEFECTUOSO`

## Shipping

- `ShippingType`: `ENVIO`, `RETIRO`
- `ShippingStatus`: `PENDIENTE`, `EN_RUTA`, `ENTREGADO`

---

## 5. Matriz resumida de entidades

| Tabla | Nombre de negocio | Contexto | Sensibilidad | Escritura principal |
|---|---|---|---|---|
| `roles` | Roles administrativos | Seguridad | bajo | seed / admin |
| `users` | Usuarios del backoffice | Seguridad | alto | admin |
| `audit_logs` | Bitacora operativa | Auditoria | medio | backend transversal |
| `categories` | Categorias comerciales | Catalogo | bajo | admin |
| `products` | Productos comerciales | Catalogo | bajo | admin |
| `skus` | Variantes operativas | Catalogo | medio | admin |
| `customers` | Clientes de negocio | CRM / ventas | alto | admin + storefront |
| `customer_accounts` | Cuenta autenticada del comprador | Auth storefront | alto | storefront |
| `customer_addresses` | Libreta de direcciones | Storefront / CRM | alto | storefront |
| `shopping_carts` | Carrito del comprador | Storefront | medio | storefront |
| `shopping_cart_items` | Lineas del carrito | Storefront | medio | storefront |
| `suppliers` | Proveedores | Abastecimiento | medio | admin |
| `purchases` | Compras a proveedor | Abastecimiento | medio | admin |
| `purchase_items` | Lineas de compra | Abastecimiento | medio | admin |
| `orders` | Pedidos comerciales | Orders | medio | admin + storefront |
| `order_items` | Lineas del pedido | Orders | medio | admin + storefront |
| `shipping` | Datos de entrega/retiro | Shipping | medio | admin + storefront |
| `sales` | Ventas | Comercial | medio | admin |
| `sale_items` | Lineas de venta | Comercial | medio | admin |
| `payments` | Pagos registrados | Comercial | medio | admin |
| `returns` | Devoluciones | Postventa | medio | admin |
| `return_items` | Lineas devueltas | Postventa | medio | admin |
| `inventory_movements` | Kardex / movimientos | Inventario | medio | backend operacional |

---

## 6. Diccionario por entidad

## 6.1 `roles`

- nombre de negocio: roles administrativos
- contexto: seguridad
- sensibilidad: bajo
- proposito: definir el tipo de acceso al backoffice
- campos clave:
  - `id`: clave tecnica
  - `name`: nombre del rol (`ADMIN`, `VENDEDOR`, `BODEGA`)
- escriben:
  - seed inicial
  - administracion de seguridad
- consumen:
  - login admin
  - guards de autorizacion
  - `admin-app`

## 6.2 `users`

- nombre de negocio: usuarios internos del sistema
- contexto: seguridad
- sensibilidad: alto
- proposito: autenticar y autorizar al personal del backoffice
- campos clave:
  - `roleId`: rol de acceso
  - `name`: nombre visible
  - `username`: identificador de login
  - `passwordHash`: hash de password, nunca password plano
  - `active`: habilita o bloquea acceso
  - `sessionVersion`: invalida JWT previos cuando cambia sesion/credencial
- escriben:
  - modulo de usuarios admin
- consumen:
  - `auth/login`
  - auditoria
  - compras, ventas, devoluciones, inventario

## 6.3 `audit_logs`

- nombre de negocio: bitacora operativa
- contexto: auditoria
- sensibilidad: medio
- proposito: dejar evidencia de acciones sensibles en la API
- campos clave:
  - `module`: modulo afectado
  - `action`: verbo o accion
  - `entityType`: tipo de entidad
  - `entityId`: id de la entidad si aplica
  - `summary`: descripcion humana breve
  - `requestId`: correlacion tecnica
  - `metadata`: detalle estructurado adicional
  - `userId`: actor si existio usuario autenticado
- nota enterprise:
  - `metadata` necesita convenciones por modulo para ser explorable de forma consistente

## 6.4 `categories`

- nombre de negocio: categorias comerciales
- contexto: catalogo
- sensibilidad: bajo
- campos clave:
  - `name`
  - `description`
  - `active`
  - `published`
- regla importante:
  - no basta con que exista; para salir al canal publico debe estar `published=true`

## 6.5 `products`

- nombre de negocio: productos comerciales
- contexto: catalogo
- sensibilidad: bajo
- campos clave:
  - `categoryId`
  - `name`
  - `description`
  - `active`
  - `published`
- regla importante:
  - agrupa SKUs; no es necesariamente la unidad final de venta operativa

## 6.6 `skus`

- nombre de negocio: variante operativa o inventariable
- contexto: catalogo + inventario
- sensibilidad: medio
- proposito: unidad concreta que se compra, vende y mueve en inventario
- campos clave:
  - `productId`
  - `skuCode`: identificador operativo unico
  - `brand`
  - `version`
  - `isOriginal`
  - `voltage`
  - `referencePrice`
  - `minStock`
  - `active`
  - `published`
- nota importante:
  - casi todos los flujos transaccionales terminan impactando un `skuId`

## 6.7 `customers`

- nombre de negocio: clientes
- contexto: CRM / ventas / storefront
- sensibilidad: alto
- contiene PII:
  - `fullName`
  - `phone`
  - `email`
  - `cedulaRuc`
  - `address`
- escribe:
  - admin
  - storefront al sincronizar cuenta comprador
- consume:
  - pedidos
  - ventas
  - cuenta del comprador

## 6.8 `customer_accounts`

- nombre de negocio: cuenta autenticada del comprador
- contexto: auth storefront
- sensibilidad: alto
- campos clave:
  - `customerId`
  - `provider`
  - `providerSubject`
  - `email`
  - `emailVerified`
  - `avatarUrl`
  - `active`
  - `sessionVersion`
  - `lastLoginAt`
- nota importante:
  - esta tabla gobierna la sesion web del comprador

## 6.9 `customer_addresses`

- nombre de negocio: direcciones del comprador
- contexto: storefront / CRM
- sensibilidad: alto
- campos clave:
  - `customerId`
  - `label`
  - `recipientName`
  - `phone`
  - `address`
  - `reference`
  - `preferred`
  - `active`
- regla importante:
  - la direccion preferida impacta defaults de checkout

## 6.10 `shopping_carts` y `shopping_cart_items`

- nombre de negocio: carrito vigente del comprador
- contexto: storefront
- sensibilidad: medio
- proposito: staging previo al checkout
- campos clave en items:
  - `cartId`
  - `skuId`
  - `quantity`
  - `unitPriceSnapshot`
- nota importante:
  - `unitPriceSnapshot` ayuda a simular/estabilizar precio visible del carrito

## 6.11 `suppliers`

- nombre de negocio: proveedores
- contexto: abastecimiento
- sensibilidad: medio
- campos clave:
  - `name`
  - `phone`
  - `email`
  - `address`
  - `active`

## 6.12 `purchases` y `purchase_items`

- nombre de negocio: compras y lineas de compra
- contexto: abastecimiento
- sensibilidad: medio
- proposito: registrar abastecimiento de inventario
- campos clave en `purchases`:
  - `supplierId`
  - `createdById`
  - `requestKey`
  - `status`
  - `notes`
  - `receivedAt`
- campos clave en `purchase_items`:
  - `purchaseId`
  - `skuId`
  - `quantity`
  - `unitCost`
- nota importante:
  - al recibir compra se generan movimientos `ENTRADA`

## 6.13 `orders` y `order_items`

- nombre de negocio: pedidos y lineas del pedido
- contexto: orders
- sensibilidad: medio
- proposito: representar intencion comercial antes de cierre de venta
- campos clave en `orders`:
  - `customerId`
  - `publicCode`: codigo visible en storefront
  - `checkoutRequestKey`: idempotencia del checkout web
  - `requestKey`: idempotencia del backoffice
  - `channel`: `WHATSAPP`, `MOSTRADOR`, `WEB`
  - `status`
  - timestamps de ciclo: `checkoutPlacedAt`, `confirmedAt`, `packedAt`, `shippedAt`, `deliveredAt`, `cancelledAt`
- campos clave en `order_items`:
  - `skuId`
  - `quantity`
  - `estimatedPrice`
- nota importante:
  - `Order` no siempre significa venta cerrada; puede terminar o no en `Sale`

## 6.14 `shipping`

- nombre de negocio: entrega o retiro
- contexto: shipping
- sensibilidad: medio
- proposito: concentrar datos logisticos del pedido
- campos clave:
  - `orderId`
  - `requestKey`
  - `type`
  - `status`
  - `address`
  - `reference`
  - `contact`
  - `contactEmail`
  - `estimatedDeliveryLabel`
  - `estimatedMinHours`
  - `estimatedMaxHours`
- nota importante:
  - `orderId` es unico; un pedido solo tiene un shipping actual

## 6.15 `sales`, `sale_items` y `payments`

- nombre de negocio: ventas, lineas y pagos
- contexto: comercial
- sensibilidad: medio
- proposito: representar cierre comercial real
- `sales` campos clave:
  - `customerId`
  - `orderId`
  - `createdById`
  - `requestKey`
  - `status`
  - `notes`
  - `closedAt`
- `sale_items` campos clave:
  - `skuId`
  - `quantity`
  - `unitPrice`
  - `discount`
- `payments` campos clave:
  - `saleId`
  - `requestKey`
  - `method`
  - `amount`
  - `reference`
- nota importante:
  - `Sale` es la que dispara salidas de inventario cuando se cierra

## 6.16 `returns` y `return_items`

- nombre de negocio: devoluciones y lineas devueltas
- contexto: postventa
- sensibilidad: medio
- proposito: registrar devoluciones parciales o totales de ventas cerradas
- `returns` campos clave:
  - `saleId`
  - `createdById`
  - `requestKey`
  - `reasonCode`
  - `reason`
- `return_items` campos clave:
  - `skuId`
  - `quantity`
  - `condition`
- nota importante:
  - una devolucion puede generar movimientos de inventario de tipo `DEVOLUCION`

## 6.17 `inventory_movements`

- nombre de negocio: kardex o movimientos de inventario
- contexto: inventario
- sensibilidad: medio
- proposito: fuente de verdad del stock calculado
- campos clave:
  - `skuId`
  - `requestKey`
  - `type`
  - `quantity`
  - `reasonCode`
  - `reason`
  - `createdById`
  - `purchaseId`
  - `saleId`
  - `returnId`
  - `createdAt`
- nota importante:
  - esta tabla es una de las mas sensibles del sistema porque afecta stock y trazabilidad al mismo tiempo

---

## 7. Tabla de PII / datos sensibles

## Alto

- `users.passwordHash`
- `users.sessionVersion`
- `customers.fullName`
- `customers.phone`
- `customers.email`
- `customers.cedulaRuc`
- `customers.address`
- `customer_accounts.providerSubject`
- `customer_accounts.email`
- `customer_accounts.avatarUrl`
- `customer_accounts.sessionVersion`
- `customer_addresses.recipientName`
- `customer_addresses.phone`
- `customer_addresses.address`
- `customer_addresses.reference`
- `shipping.contact`
- `shipping.contactEmail`

## Medio

- `audit_logs.metadata`
- `payments.reference`
- `orders.notes`
- `sales.notes`
- `purchases.notes`
- `returns.reason`
- `inventory_movements.reason`

---

## 8. Fuente de verdad por proceso

| Proceso | Fuente principal |
|---|---|
| seguridad admin | `users`, `roles` |
| sesion comprador | `customer_accounts` |
| catalogo publico | `categories`, `products`, `skus` con `active` + `published` |
| carrito | `shopping_carts`, `shopping_cart_items` |
| checkout web | `orders`, `order_items`, `shipping` |
| abastecimiento | `purchases`, `purchase_items`, `inventory_movements` |
| cierre comercial | `sales`, `sale_items`, `payments`, `inventory_movements` |
| postventa | `returns`, `return_items`, `inventory_movements` |
| stock calculado | `inventory_movements` |
| evidencia de acciones | `audit_logs` |

---

## 9. Campos que un analista deberia mirar primero

Si quieres entender la operacion del sistema rapido, empieza por estos campos:

- `skus.skuCode`
- `skus.referencePrice`
- `skus.minStock`
- `orders.publicCode`
- `orders.channel`
- `orders.status`
- `sales.status`
- `purchases.status`
- `payments.method`
- `returns.reasonCode`
- `inventory_movements.type`
- `inventory_movements.reasonCode`
- `audit_logs.module`
- `audit_logs.action`
- `customer_addresses.preferred`

---

## 10. Lo que todavia conviene ampliar en una siguiente version

Este diccionario ya es bastante mas util que un simple listado de tablas, pero en una version futura todavia conviene sumar:

- retencion formal por entidad
- ownership por equipo o responsable
- reglas de archivado
- data lineage mas rigido para reportes
- convenciones cerradas para `audit_logs.metadata`
- matriz de estados y transiciones por entidad

---

## 11. Resumen corto

Si quisieras resumirlo en una frase:

"El diccionario de datos enterprise no solo dice que tablas existen; explica que significan, quien las usa, que tan sensibles son y cual es su papel real dentro del negocio." 
