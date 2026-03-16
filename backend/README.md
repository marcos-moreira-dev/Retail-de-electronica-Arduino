# Backend V1

API administrativa y publica para ElectroMakers GYE.

## Cobertura funcional

- catalogo, SKUs y publicacion publica
- clientes y proveedores
- inventario por movimientos
- compras y recepcion
- pedidos, shipping y logistica
- ventas, pagos y devoluciones
- reportes y dashboard
- auth admin con JWT + RBAC
- storefront publico, auth Google, carrito, direcciones y orden web no fiscal

## Estado verificado

- `npm run build` OK
- `npm run test` OK
- `npm run test:e2e` OK
- `npm run test:integration` OK
- `npx.cmd prisma migrate deploy` OK en base limpia
- `npx.cmd prisma db seed` OK

## Seed demo

El seed actual ya no solo crea `admin`.

Ahora repuebla una base demo completa y destructiva para desarrollo con:

- `30` usuarios
- `30` categorias
- `36` productos
- `48` SKUs
- `30` clientes
- `30` proveedores
- `30` compras
- `30` pedidos
- `30` ventas
- `30` devoluciones
- `120` audit logs

Ademas deja:

- `60` direcciones
- `30` cuentas web
- `30` carritos
- `60` items de carrito
- `60` items de compra
- `60` items de pedido
- `60` items de venta
- `34` pagos
- `142` movimientos de inventario

Importante:

- el seed hace `TRUNCATE` y vuelve a poblar la base
- esta pensado para desarrollo y demo, no para produccion
- el usuario demo principal queda en `admin / admin123`

## Arranque local

```powershell
Copy-Item .env.example .env -Force
Copy-Item .env.test.example .env.test -Force
# reemplaza CHANGE_ME_* en .env
docker compose up -d
npx.cmd prisma migrate deploy
npx.cmd prisma db seed
npm.cmd run dev
```

Notas:

- PostgreSQL del proyecto publica en `localhost:5433`
- se eligio `5433` para evitar conflicto con instalaciones locales en `5432`
- Swagger queda en `http://localhost:3000/api/v1/docs`

## Scripts

- `npm run dev`
- `npm run build`
- `npm run test`
- `npm run test:e2e`
- `npm run test:integration`
- `npm run prisma:studio`

## Documentacion recomendada

- [../docs/00_INDICE_DE_ESTUDIO.md](../docs/00_INDICE_DE_ESTUDIO.md)
- [../docs/01_PRODUCTO_Y_ALCANCE.md](../docs/01_PRODUCTO_Y_ALCANCE.md)
- [../docs/03_BACKEND_DOMINIO_Y_API.md](../docs/03_BACKEND_DOMINIO_Y_API.md)
- [../docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md](../docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md)
- [../docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md](../docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md)
- [docs/01_BACKEND_INDICE_Y_MAPA_DOCUMENTAL.md](docs/01_BACKEND_INDICE_Y_MAPA_DOCUMENTAL.md)

## Cierre V1

Para la V1 pedida por el levantamiento, el backend queda cerrado: cobertura funcional alineada, configuracion mas segura, migraciones reproducibles y las tres capas de prueba en verde.

## Nota de hardening transaccional

- `storefront checkout`, `confirmacion de pedidos` y `cierre de ventas` ya revalidan stock dentro de transacciones serializables con reintentos cortos por conflicto.
- el checkout web ahora detecta cambios concurrentes del carrito antes de confirmar y evita duplicar una orden sobre la misma cesta.
- el checkout web tambien acepta una llave de idempotencia durable para devolver la misma orden cuando el cliente reintenta la confirmacion.
- `create sale`, `create purchase` y `add payment` ya aceptan `Idempotency-Key` para deduplicar reintentos del backoffice sobre la misma mutacion.
- `create order`, `create return` y `inventory adjustments` ya aceptan `Idempotency-Key` para reducir duplicados operativos del backoffice.
- `create shipping` ya reutiliza el mismo registro cuando el backoffice reintenta el POST con la misma llave de idempotencia.
- `admin` y `storefront` ya emiten cookie HttpOnly de sesion y las estrategias JWT aceptan bearer o cookie para facilitar una migracion gradual mas segura.
