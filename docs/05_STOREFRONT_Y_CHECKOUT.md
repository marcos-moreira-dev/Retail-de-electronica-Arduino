# 05 Storefront Y Checkout

## Para que existe

`storefront` es la superficie transaccional del comprador.

No es una landing bonita ni un panel interno. Su trabajo es convertir catalogo publicado en una orden web usable.

## Recorrido principal del comprador

1. navega catalogo y detalle de producto
2. inicia sesion con Google
3. mantiene carrito y direcciones
4. simula checkout
5. confirma orden web
6. revisa historial, detalle y tracking

## Que cubre la V1

- home comercial dentro de la app
- catalogo publico publicado
- detalle de producto con SKUs
- login del comprador con Google
- cuenta y libreta de direcciones
- carrito persistido
- checkout con simulacion previa
- historial, detalle y tracking de ordenes

## Que NO cubre todavia

- checkout invitado
- pago online real
- promociones avanzadas
- busqueda comercial avanzada
- notificaciones transaccionales maduras

## Reglas clave del flujo

- si no hay sesion, los flujos protegidos redirigen a acceso
- el checkout depende de cuenta activa del comprador
- `ENVIO` y `RETIRO` no piden lo mismo
- la simulacion valida antes de confirmar
- la orden web es comercial, no fiscal

## Patrones tecnicos importantes

- `storefront-session.service.ts` para sesion y perfil
- `storefront-cart.state.service.ts` para sincronizacion del carrito
- facades de checkout para separar UI, estado y orquestacion
- guards e interceptor para proteger rutas y rehidratar sesion

## Tono correcto del storefront

Debe sonar:

- comercial
- claro
- confiable
- orientado a compra

No debe sonar:

- tecnico
- administrativo
- como consola de depuracion

## Que aprender aqui si quisieras recrearlo

- como separar catalogo publico y cuenta autenticada
- como integrar Google Identity en Angular sin contaminar toda la app
- como manejar carrito persistido por sesion
- como modelar un checkout sin pago real pero con orden consistente
- como dividir login, cuenta, carrito, checkout y ordenes en una SPA clara

## Puntos donde conviene estudiar el codigo

- `storefront/src/app/core/auth/`
- `storefront/src/app/core/cart/`
- `storefront/src/app/features/checkout/`
- `storefront/src/app/features/account/`
- `storefront/src/app/features/orders/`

## Pendientes razonables de V1.1

- smoke manual completo con cuenta Google real
- polish de UX en cuenta, ordenes y postventa
- mejora de busqueda y descubrimiento comercial

## Complementos

- `docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md`
- `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
- `docs/12_PAGOS_E_INTEGRACIONES_EXTERNAS.md`
