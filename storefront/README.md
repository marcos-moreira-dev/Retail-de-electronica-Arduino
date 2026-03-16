# Storefront

App Angular cliente del ecommerce.

## Stack

- Angular 21.2.1
- SCSS
- Standalone components
- Router con `loadComponent`

## Alcance

- login Google del comprador
- catalogo publicado
- carrito
- checkout
- direcciones
- historial y tracking de ordenes

## Estado V1

- cerrado para V1 del comprador
- `build` OK
- `18` archivos de prueba
- `78` pruebas frontend OK

## Scripts

- `npm run start`
- `npm run build`
- `npm run build:render`
- `npm run lint`
- `npm run test`

## Configuracion local

- `npm run start` usa `proxy.conf.json` para enviar `/api/*` a `http://localhost:3000`
- `src/index.html` expone dos metas para runtime:
  - `storefront-api-base`
  - `storefront-google-client-id`
- `storefront/public/runtime-config.js` controla `apiBaseUrl`, `googleClientId` y `googleAllowedOrigins`

Para Render se puede generar con `npm run build:render` usando:

- `PUBLIC_STOREFRONT_API_BASE_URL`
- `PUBLIC_STOREFRONT_GOOGLE_CLIENT_ID`
- `PUBLIC_STOREFRONT_ALLOWED_ORIGINS`

Si el `storefront-google-client-id` queda vacio, la UI muestra el estado de "login no configurado" sin romper el resto del storefront.

## Google login en local

Si Google devuelve `Error 400: origin_mismatch`, el problema no esta en Angular ni en el backend.

Debes usar el mismo Client ID en:

- `storefront/public/runtime-config.js`
- `backend/.env` en `STOREFRONT_GOOGLE_CLIENT_ID`

Y luego registrar en Google Cloud Console, dentro del mismo OAuth Client:

- `http://localhost:4200`
- `http://127.0.0.1:4200`

Ruta tipica en Google Cloud Console:

1. `APIs & Services`
2. `Credentials`
3. abrir tu `OAuth 2.0 Client ID`
4. agregar esos valores en `Authorized JavaScript origins`

Este storefront no usa redirect URI para el boton GIS actual; el punto critico es el origen JavaScript.

## Nota de estabilidad Angular

- El storefront vuelve a usar `zone.js` como contrato base de change detection mientras conviven pantallas nuevas con cargas imperativas por `await` y componentes aun no migrados a signals de extremo a extremo.
- `checkout`, `account` y `orders` ya delegan reglas de negocio y payloads a facades de feature para reducir logica incrustada en pantallas grandes.
- `checkout-page` ya delega tambien la orquestacion de direcciones, simulacion y submit a una facade de flujo para reducir codigo de coordinacion dentro del componente.
- Los `401` limpian sesion local y redirigen a `cuenta` preservando `returnUrl` seguro para reintentar el flujo autenticado.
- Cuando el comprador cierra sesion desde la shell se intenta revocar tambien el token del backend antes de limpiar el navegador.
- El submit de checkout ya envia una llave de idempotencia basada en la simulacion activa para evitar ordenes duplicadas por reintentos del navegador.
- La sesion del comprador ya se rehidrata desde cookie HttpOnly del backend; el token deja de persistirse en `localStorage`.

## Cierre tecnico V1

- auth, guard, interceptor, shell y retorno post-login ya quedaron unificados
- home, catalogo, producto, carrito, checkout, cuenta y ordenes tienen cobertura automatizada util
- la deuda restante ya es opcional V1.1, no bloqueante para la entrega V1
