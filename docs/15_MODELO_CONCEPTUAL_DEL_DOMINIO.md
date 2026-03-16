# 15 Modelo Conceptual Del Dominio

## Proposito del documento

Este documento describe el modelo conceptual del dominio de `ElectroMakers GYE` antes de hablar de SQL fisico o de implementacion concreta.

Su objetivo es dejar claro:

- que entidades existen
- que significan dentro del negocio
- como se relacionan
- que cardinalidades gobiernan la V1

## Alcance de esta fase

Este modelo conceptual cubre:

- seguridad administrativa
- catalogo
- clientes y cuentas web
- compras
- pedidos
- ventas
- pagos administrativos
- devoluciones
- inventario por movimientos
- auditoria

## Limite de este documento

Aqui no se fija todavia:

- el diagrama logico final de PostgreSQL
- tipos SQL por columna
- indices fisicos detallados
- scripts de migracion

---

## 1) Convenciones conceptuales usadas

- `pk_id` representa un identificador conceptual interno
- `active` representa disponibilidad operativa interna
- `published` representa visibilidad comercial/publica
- el stock no es una entidad aislada; se deriva de movimientos

---

## 2) Entidades conceptuales principales

### 2.1 Rol administrativo

Representa el nivel de acceso de un operador interno.

### 2.2 Usuario administrativo

Representa la cuenta interna con la que una persona opera el sistema administrativo.

Atributos conceptuales:

- `pk_id`
- `rol`
- `nombre`
- `username`
- `credencial`
- `estado`

Observacion:

- la credencial es concepto de acceso; en implementacion real se guarda como `password_hash`

### 2.3 Categoria

Agrupa productos publicados y facilita navegacion comercial y operativa.

### 2.4 Producto

Representa un articulo comercial generico.

### 2.5 SKU

Representa una variante comercial concreta del producto.

### 2.6 Cliente

Representa a la persona que compra o encarga productos.

### 2.7 Cuenta de comprador web

Representa la identidad autenticada del cliente para `storefront`.

### 2.8 Direccion del cliente

Representa la libreta de direcciones del comprador web para envios.

### 2.9 Proveedor

Representa la contraparte comercial que abastece mercaderia.

### 2.10 Compra

Representa el documento de abastecimiento hacia proveedor.

### 2.11 Item de compra

Representa cada SKU comprado, con cantidad y costo.

### 2.12 Pedido

Representa la intencion comercial del cliente.

### 2.13 Item de pedido

Representa cada SKU solicitado dentro del pedido.

### 2.14 Shipping

Representa la logistica asociada al pedido.

### 2.15 Venta

Representa la transaccion comercial cerrada.

### 2.16 Item de venta

Representa cada SKU vendido con precio aplicado y descuento.

### 2.17 Pago

Representa un abono asociado a una venta.

### 2.18 Devolucion

Representa la correccion posterior a una venta cerrada.

### 2.19 Item de devolucion

Representa los SKUs devueltos y su condicion o motivo.

### 2.20 Movimiento de inventario

Representa el hecho que altera la existencia disponible.

### 2.21 Log de auditoria

Representa la trazabilidad de acciones sensibles del sistema.

---

## 3) Relaciones conceptuales clave

- `Rol 1 --- N Usuario`
- `Categoria 1 --- N Producto`
- `Producto 1 --- N SKU`
- `Cliente 1 --- 0..1 CuentaWeb`
- `Cliente 1 --- N DireccionCliente`
- `Proveedor 1 --- N Compra`
- `Compra 1 --- N ItemCompra`
- `Cliente 1 --- N Pedido`
- `Pedido 1 --- N ItemPedido`
- `Pedido 1 --- 0..1 Shipping`
- `Pedido 1 --- 0..1 Venta`
- `Venta 1 --- N ItemVenta`
- `Venta 1 --- N Pago`
- `Venta 1 --- N Devolucion`
- `SKU 1 --- N MovimientoInventario`
- `Usuario 1 --- N Auditoria`

---

## 4) Reglas del dominio que explican el modelo

- el inventario real se deriva de `Movimientos de inventario`
- una venta `CERRADA` no se corrige editando el documento: se corrige por `Devolucion`
- `active` y `published` no significan lo mismo
- `Pedido` y `Venta` son conceptos distintos
- `Cuenta de comprador web` y `Usuario administrativo` son identidades separadas
- `Shipping` depende del tipo `ENVIO` o `RETIRO`

---

## 5) Base textual para futuro diagrama Mermaid

Si luego quieres pasar esto a Mermaid, la ruta sana es:

1. tomar estas entidades conceptuales
2. dibujar solo relaciones de negocio principales
3. dejar atributos fisicos para el modelo logico, no para el conceptual

Entidades minimas del diagrama conceptual:

- Rol
- Usuario
- Categoria
- Producto
- SKU
- Cliente
- CuentaWeb
- DireccionCliente
- Proveedor
- Compra
- Pedido
- Shipping
- Venta
- Pago
- Devolucion
- MovimientoInventario
- Auditoria

## Conclusion

Este documento deja la base semantica para tu futuro diagrama conceptual en Mermaid y para el siguiente informe de normalizacion.
