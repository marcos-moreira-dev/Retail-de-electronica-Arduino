# Admin App V1

Aplicacion Angular para operacion interna de ElectroMakers GYE.

## Cobertura funcional

- login admin y control de acceso por rol
- dashboard
- categorias, productos y SKUs
- clientes y proveedores
- usuarios, roles y buscador global del shell
- stock y movimientos
- compras y detalle de compra
- pedidos, shipping y bandeja de logistica
- ventas, pagos, devoluciones y detalle de postventa
- reportes y auditoria

## Estado verificado

- `npm.cmd run build` OK
- `npm.cmd test -- --watch=false` OK
- `23` archivos de prueba
- `76` pruebas frontend OK

## Arranque local

```powershell
npm start -- --port 4201
```

Requiere backend disponible en `http://localhost:3000` via proxy.

## Nota de estabilidad Angular

- La app vuelve a usar `zone.js` como base de change detection mientras se estabilizan los modulos escritos con cargas imperativas por `await` y formularios administrativos.
- La shell lateral mantiene una navegacion derivada y estable para evitar renders repetidos con `routerLinkActive`.
- La shell superior ya expone un buscador funcional de modulos basado en la misma configuracion de navegacion visible por rol.
- Los modulos que precargan combos auxiliares ya no bloquean la tabla principal y respetan el maximo de pagina permitido por la API administrativa.
- Los `401` ahora limpian sesion local y redirigen al login preservando `returnUrl` seguro.
- El cierre de sesion del shell intenta revocar tambien la sesion del backend antes de limpiar el navegador.
- Los formularios criticos de `pedidos`, `ventas` y `compras` ya delegan validacion y construccion de payload a facades de feature para reducir acoplamiento en pantalla.
- Los submits criticos de `ventas`, `compras` y `pagos` ya envian `Idempotency-Key` para evitar duplicados en reintentos del backoffice.
- `pedidos`, `devoluciones` y `ajustes de inventario` tambien envian `Idempotency-Key` en mutaciones sensibles del backoffice.
- La creacion de shipping en detalle de pedido tambien envia `Idempotency-Key` para tolerar reintentos del backoffice.
- La sesion admin ya se rehidrata desde cookie HttpOnly del backend; el token deja de persistirse en `localStorage`.
- `admin-order-detail` y `admin-sale-detail` ya delegan validaciones y armado de payload a facades especificas para reducir logica de dominio incrustada en pantalla.

## Scripts

- `npm start`
- `npm run build`
- `npm run build:render`
- `npm run lint`
- `npm test`

## Configuracion runtime

- `admin-app/public/runtime-config.js` controla `apiBaseUrl`
- en local el valor por defecto sigue siendo `/api/v1`
- para Render se puede generar con `npm run build:render` usando `PUBLIC_ADMIN_API_BASE_URL`

## Documentacion recomendada

- [../docs/00_INDICE_DE_ESTUDIO.md](../docs/00_INDICE_DE_ESTUDIO.md)
- [../docs/01_PRODUCTO_Y_ALCANCE.md](../docs/01_PRODUCTO_Y_ALCANCE.md)
- [../docs/04_ADMIN_APP_OPERACION_Y_UX.md](../docs/04_ADMIN_APP_OPERACION_Y_UX.md)
- [../docs/09_PRUEBAS_CI_Y_VERIFICACION.md](../docs/09_PRUEBAS_CI_Y_VERIFICACION.md)
- [../docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md](../docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md)

## Cierre V1

Para la V1 administrativa, la app ya cubre el alcance operativo pedido por el levantamiento y no tiene deuda tecnica bloqueante.
