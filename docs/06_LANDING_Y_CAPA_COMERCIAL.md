# 06 Landing Y Capa Comercial

## Para que existe

`landing` es la superficie comercial de descubrimiento.

No debe duplicar al storefront ni intentar resolver el checkout. Su trabajo es:

- presentar la marca
- mostrar catalogo teaser
- explicar propuesta de valor
- captar trafico organico
- llevar al visitante hacia el storefront

## Stack y enfoque

- Astro
- salida `SSG`
- enfoque en contenido, SEO y performance
- separacion explicita respecto al flujo transaccional

## Lo que ya hace bien

- home comercial
- pagina sobre nosotros
- catalogo teaser
- SEO base por pagina
- accesibilidad base
- i18n `es/en`
- smoke post-build

## Lo que debe evitar

- duplicar carrito o checkout
- mezclar copy de operacion interna
- inflarse con logica que pertenece al storefront
- convertirse en otra SPA sin necesidad real

## Papel dentro del sistema completo

- atrae al visitante
- presenta categorias y productos destacados
- deriva hacia el canal correcto
- convive con el backend sin depender de los flujos autenticados del comprador

## Que aprender aqui si quisieras recrearlo

- cuando conviene una landing separada de la app transaccional
- como usar Astro para marketing y SEO
- como trabajar contenido y performance sin mezclar negocio transaccional

## Deuda real restante

- QA visual final
- revisar assets definitivos
- pulido de contenido final y conversion

Nada de eso reabre la arquitectura. Es cierre comercial, no rescate tecnico.

## Rutas utiles

- `landing/src/pages/`
- `landing/src/components/`
- `landing/src/styles/`

## Complementos

- `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
- `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
