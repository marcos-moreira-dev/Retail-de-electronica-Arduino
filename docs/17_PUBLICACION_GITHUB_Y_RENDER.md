# 17 Publicacion Github Y Render

## Objetivo

Este documento resume como dejar el proyecto listo para GitHub y como preparar un despliegue posterior en Render sin improvisar la estrategia de ambientes.

## Que se publica en GitHub

- codigo fuente
- `README.md`
- documentacion canonica `docs/00..17`
- `LICENSE`
- migraciones Prisma
- SQL de apoyo y diccionario de datos
- capturas en `images/v1/`

## Que no se publica

- `.env`
- secretos reales
- logs locales
- `dist/`, caches y artefactos generados

## Archivos de ejemplo para calibrar ambientes

El repo ya deja ejemplos concretos para no adivinar variables:

- `backend/.env.example`
- `backend/.env.production.example`
- `backend/.env.render.example`
- `admin-app/.env.example`
- `storefront/.env.example`
- `landing/.env.example`
- `render.env.example`

## Contrasenas del admin

La contrasena del admin no se guarda en el frontend.

El `admin-app` solo envia la credencial al backend.

El backend:

- la persiste como `passwordHash`
- la compara con `bcrypt.compare(...)`

## Estrategia recomendada en Render

El repo ya incluye un punto de partida en `render.yaml`.

### Backend como Web Service

- root: `backend/`
- build: `npm install && npm run build`
- start: `npm run start:prod`

Variables minimas:

- `DATABASE_URL`
- `JWT_SECRET`
- `STOREFRONT_CUSTOMER_JWT_SECRET`
- `STOREFRONT_GOOGLE_CLIENT_ID`
- `CORS_ALLOWED_ORIGINS`

### Landing como Static Site

- root: `landing/`
- build: `npm install && npm run build`
- publish: `dist/`

### Storefront como Static Site

- root: `storefront/`
- build: `npm install && npm run build`
- publish: salida de Angular build
- `runtime-config.js` debe apuntar al backend publicado
- Google Cloud Console debe autorizar el dominio real

### Admin app como Static Site

- root: `admin-app/`
- build: `npm install && npm run build`
- publish: salida de Angular build
- `runtime-config.js` debe apuntar al backend publicado

## Ajustes necesarios antes de Render

- backend con secretos reales y CORS correcto
- `admin-app/public/runtime-config.js` con URL real de API
- `storefront/public/runtime-config.js` con URL real de API y `googleClientId`
- `landing` con `PUBLIC_SITE_URL` y `PUBLIC_STOREFRONT_URL`
- Google Cloud Console con origenes autorizados para el dominio final

Si quieres preparar todo antes de entrar al panel de Render, toma `render.env.example` como hoja de trabajo central.

## Nota importante sobre SPAs

`admin-app` y `storefront` son SPAs.

Si se sirven como sitios estaticos, el despliegue debe contemplar fallback de rutas hacia `index.html` para que funcionen rutas profundas como:

- `/pedidos/22`
- `/checkout`
- `/ordenes/WEB-.../tracking`

## Checklist final antes de publicar

- `backend`: build y tests en verde
- `admin-app`: lint, build y tests en verde
- `storefront`: lint, build y tests en verde
- `landing`: verify en verde
- `README.md` actualizado
- `LICENSE` agregado
- capturas reales en `images/v1/`
- docs canonicas alineadas

## Conclusion

El proyecto ya esta en un punto sano para GitHub.

Para Render, lo unico que no debe improvisarse es:

- variables de entorno
- CORS
- runtime config de frontends
- origenes autorizados de Google
