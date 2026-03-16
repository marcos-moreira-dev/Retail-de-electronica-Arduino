# 08 STOREFRONT GOOGLE ORIGIN MISMATCH

## Sintoma

El comprador intenta iniciar sesion con Google y aparece:

- `Error 400: origin_mismatch`
- `You can't sign in to this app because it doesn't comply with Google's OAuth 2.0 policy`

## Causa real

El OAuth Client ID usado por el storefront no tiene registrado el origen actual del navegador en Google Cloud Console.

En este proyecto, el origen local esperado es:

- `http://localhost:4200`
- opcionalmente `http://127.0.0.1:4200`

## Que revisar

1. `storefront/public/runtime-config.js`
2. `backend/.env` en `STOREFRONT_GOOGLE_CLIENT_ID`
3. Google Cloud Console -> `APIs & Services` -> `Credentials`

## Regla de consistencia

El mismo Client ID debe existir en frontend y backend.

Si cambias el Client ID en uno solo, el flujo queda incoherente.

## Correccion paso a paso

1. Abre tu OAuth Client en Google Cloud Console.
2. En `Authorized JavaScript origins`, agrega:
   - `http://localhost:4200`
   - `http://127.0.0.1:4200`
3. Guarda cambios.
4. Copia ese mismo Client ID en:
   - `storefront/public/runtime-config.js`
   - `backend/.env`
5. Reinicia `storefront` y `backend`.

## Nota importante

Este storefront usa Google Identity Services con boton JS. Para este flujo, el dato critico es el origen JavaScript autorizado, no un redirect URI tradicional.
