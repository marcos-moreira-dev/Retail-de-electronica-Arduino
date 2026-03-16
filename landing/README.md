# Landing

Landing publica en Astro para ElectroMakers GYE.

## Stack

- Astro 5.18.0
- CSS con variables de tema
- i18n `es/en`

## Scripts

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run check`
- `npm run smoke`
- `npm test`
- `npm run verify`
- `npm run audit:prod`

## Alcance de esta app

- marketing y presentacion comercial
- puente al `storefront`
- no incluye carrito ni checkout
- base de accesibilidad para experiencia publica
- SEO base por pagina
- catalogo destacado por familias sin duplicar el flujo de compra de la tienda completa
- assets estables optimizados con `astro:assets`
- smoke test estatico post-build

## Estrategia de render y catalogo

La estrategia elegida para V1 es:

- `SSG` con Astro
- lectura de catalogo publico real en build cuando el backend esta disponible
- fallback local controlado cuando el backend no responde

Esto permite:

- buen SEO
- HTML comercial rapido
- despliegue estatico simple
- builds resistentes aun si el backend no esta arriba

La decision formal esta documentada en:

- `../docs/FRONTEND_11_DECISION_ESTRATEGIA_LANDING_V1.md`
- `../docs/FRONTEND_22_LANDING_I18N_Y_ACCESIBILIDAD_V1.md`

## Estado V1 actual

- `build` OK
- `astro check` OK
- `smoke` OK
- rutas `es/en` operativas
- pagina publica de accesibilidad incluida
- `canonical`, `hreflang`, Open Graph, Twitter Card y JSON-LD base activos
- catalogo destacado orientado a derivar compra a la tienda completa
- URLs externas centralizadas
- modulo de catalogo desacoplado en API, helpers, mappers y tipos

## Variables de entorno

Usa `.env.example` como referencia.

- `PUBLIC_STOREFRONT_URL`
- `PUBLIC_STOREFRONT_API_BASE_URL`
- `PUBLIC_ADMIN_URL`
- `PUBLIC_SITE_URL`
