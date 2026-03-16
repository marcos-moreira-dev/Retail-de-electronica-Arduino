# 12 Pagos E Integraciones Externas

## Estado actual

La V1 actual no cobra online. El checkout web genera una orden comercial no fiscal.

Eso no es una carencia accidental. Fue una decision de alcance.

## Integracion externa que si existe hoy

### Google login del storefront

La autenticacion del comprador ya depende de un servicio externo real:

- Google Identity Services
- Client ID valido
- configuracion consistente entre frontend y backend
- origen JavaScript autorizado en Google Cloud Console para el host real del storefront

Esto ya enseña una leccion importante: una integracion externa no es solo codigo; tambien es configuracion, operacion y validacion del entorno.

En local, el caso mas comun es `origin_mismatch` cuando el OAuth Client no autoriza `http://localhost:4200`.

## Integracion externa que aun no existe

### Pago online real

Para abrir esa etapa haria falta:

- una pasarela concreta
- credenciales comerciales reales
- webhook seguro
- trazabilidad de conciliacion
- estados de pago bien definidos
- politica de reintentos y fallos

## Por que si es viable agregarlo luego

Porque la base actual ya existe:

- carrito persistido
- checkout autenticado
- simulacion previa
- orden web consistente
- ventas y pagos administrativos modelados

El salto real no es rehacer arquitectura. Es agregar una capa de pago bien diseñada.

## Modelo recomendado para V1.2

- mantener la orden web como documento independiente del pago
- crear `payment intent` o equivalente
- escuchar webhooks del PSP
- conciliar estados de pago de forma server-to-server
- decidir si la venta real nace automaticamente o por aprobacion posterior

## Lo que NO conviene hacer

- meter varias pasarelas al mismo tiempo
- mezclar "orden creada" con "pago aprobado"
- confiar solo en el callback del navegador
- exponer secretos de PSP en frontend

## Requisitos externos reales

- cuenta comercial con la pasarela elegida
- credenciales y entornos por ambiente
- reglas de reverso, rechazo y conciliacion
- politica clara sobre comprobante fiscal y devoluciones

## Que te enseña este proyecto aunque aun no tenga pagos online

- como dejar listo un checkout sin inflarlo antes de tiempo
- como separar orden, pago y venta
- como diseñar para crecimiento sin rehacer la base

## Complementos

- `docs/05_STOREFRONT_Y_CHECKOUT.md`
- `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
