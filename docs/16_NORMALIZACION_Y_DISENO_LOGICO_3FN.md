# 16 Normalizacion Y Diseno Logico 3FN

## Contexto

Este proyecto no parte de una tabla unica desordenada. Parte de un modelo relacional ya bastante maduro sobre PostgreSQL + Prisma.

Por eso este informe no describe una migracion dramatica de V0 a V1: describe por que el modelo actual ya esta cerca de una 3FN practica y que puntos conviene vigilar para justificarla didacticamente.

## Objetivo del informe

- dejar evidencia de normalizacion razonable
- explicar por que el modelo actual es sano
- separar nivel conceptual, logico y fisico
- dejar base para un futuro diagrama logico en pgAdmin o Mermaid

---

## 1) Fuente de verdad para este analisis

1. `backend/prisma/schema.prisma`
2. `backend/prisma/migrations/`
3. `db/sql/database/db.sql`
4. `db/docs/DATABASE.md`
5. `db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md`

## Hace falta pgAdmin ahora?

No para:

- escribir el modelo conceptual
- redactar el informe de normalizacion
- justificar 1FN, 2FN y 3FN

Si ayuda mas adelante para:

- extraer un diagrama logico visual desde PostgreSQL
- revisar relaciones fisicas ya materializadas
- exportar capturas del modelo relacional

En otras palabras: hoy no estas creando otra base aparte. El proyecto ya usa PostgreSQL real; Prisma solo gobierna el modelo y las migraciones sobre esa misma base.

---

## 2) Diagnostico general del modelo actual

## Lo que ya esta bien

- entidades separadas por concepto de negocio
- claves primarias simples y claras
- relaciones mediante FK explicitas
- tablas hijas naturales en compra, pedido, venta y devolucion
- identidad administrativa separada de identidad del comprador web
- inventario modelado por movimientos en vez de stock fijo redundante

## 3) Analisis por forma normal

## 1FN

### Estado general: cumplida razonablemente

Porque:

- cada tabla tiene clave primaria clara
- los atributos son escalares
- no hay grupos repetitivos del tipo `telefono1`, `telefono2`
- las colecciones viven en tablas hijas (`*_items`, `payments`, `customer_addresses`)

## 2FN

### Estado general: cumplida razonablemente

La mayoria de tablas usa PK sustituta simple, asi que la dependencia parcial casi no aparece como problema principal.

Donde vale la pena explicarla didacticamente:

- `sale_items`
- `order_items`
- `purchase_items`

Cada fila representa una combinacion concreta de documento + SKU, por lo que los atributos del detalle dependen del hecho completo, no de una parte aislada.

## 3FN

### Estado general: muy bien encaminada / practicamente cumplida para V1

Se cumple porque el modelo evita guardar derivados innecesarios como verdad principal.

### Caso mas importante

No existe una tabla `stock_actual` como fuente maestra redundante.

En su lugar:

- el stock se deriva desde `inventory_movements`

Eso reduce anomalias de actualizacion y evita una redundancia clasica.

### Otros puntos sanos

- `CustomerAccount` separa auth web de `Customer`
- `Shipping` sale de `Order`, no se incrusta por todas partes
- `Payment` cuelga de `Sale`
- `RoleName`, `OrderStatus`, `ShippingType` y otros enums no fuerzan catálogos artificiales innecesarios para esta V1

---

## 4) Posibles puntos de vigilancia

### Campos opcionales de contacto

`phone`, `email`, `reference` y similares son aceptables en V1 mientras el alcance siga simple.

### Enums y catálogos

No hace falta convertir cada enum en tabla solo para verse mas normalizado.

### Documento comercial vs documento fiscal

La orden web no se usa como comprobante fiscal. Eso evita forzar atributos contables que hoy no pertenecen al dominio de V1.

---

## 5) Resumen practico por bloques

### Seguridad

- `roles`
- `users`

Sano: rol separado de usuario; password persistida como hash.

### Catalogo

- `categories`
- `products`
- `skus`

Sano: categoria, producto y variante no se confunden.

### Personas y cuentas web

- `customers`
- `customer_accounts`
- `customer_addresses`

Sano: cliente, auth web y direcciones son conceptos distintos.

### Operacion

- `purchases` + `purchase_items`
- `orders` + `order_items` + `shipping`
- `sales` + `sale_items` + `payments`
- `returns` + `return_items`
- `inventory_movements`
- `audit_logs`

Sano: cada evento del negocio tiene su propia entidad y su propia historia.

---

## 6) Base para futuro modelo logico

Si luego quieres pasar al diagrama logico:

1. usar `schema.prisma` como fuente principal
2. verificar en PostgreSQL las FK realmente aplicadas
3. exportar el esquema desde pgAdmin si quieres evidencia visual
4. contrastar el diagrama con este informe para no mezclar nivel conceptual y nivel fisico

## Recomendacion practica

Para tu secuencia didactica:

1. `15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
2. Mermaid conceptual
3. `16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`
4. diagrama logico desde PostgreSQL/pgAdmin

## Conclusion

El modelo actual ya esta en una posicion buena para defender 3FN practica:

- sin sobredisenar
- sin inventar catalogos innecesarios
- con separacion clara entre catalogo, auth, operacion e inventario
