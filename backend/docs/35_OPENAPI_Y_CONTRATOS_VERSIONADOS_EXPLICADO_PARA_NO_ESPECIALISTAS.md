# OpenAPI, Swagger y contratos versionados explicados facil

## 1. Para que sirve este documento

Este documento explica en lenguaje simple:

- que es Swagger
- que es OpenAPI
- por que un contrato API versionado importa
- por que no alcanza con "ver Swagger en el navegador"
- como se aplica esto en este proyecto

La idea es que puedas estudiar arquitectura e integraciones sin tener que dominar primero toda la jerga.

---

## 2. Que es una API

Una API es el conjunto de rutas, requests y respuestas con las que otras partes del sistema se comunican con el backend.

Ejemplos de este proyecto:

- `POST /auth/login`
- `GET /orders`
- `POST /storefront/orders/checkout`
- `POST /sales/:id/payments`

Cada una tiene:

- parametros
- body esperado
- reglas
- respuesta esperada
- errores posibles

---

## 3. Que es Swagger

Swagger suele ser la interfaz visual que te deja explorar la API desde el navegador.

En este proyecto la ves en:

- `/api/v1/docs`

Sirve para:

- ver endpoints
- ver DTOs
- probar requests
- entender respuestas

Pero Swagger UI no siempre es suficiente como contrato formal porque depende de levantar el backend.

---

## 4. Que es OpenAPI

OpenAPI es el documento estructurado que describe la API de forma portable.

Normalmente vive como JSON o YAML.

Ese documento puede decir, por ejemplo:

- que rutas existen
- que metodo HTTP usan
- que campos recibe cada endpoint
- que esquema devuelve
- que status codes puede responder
- que autenticacion requiere

Piensa asi:

- Swagger UI = la vista visual
- OpenAPI = el contrato exportable y procesable por herramientas

---

## 5. Por que un contrato versionado importa

Si solo miras la API corriendo en vivo, tienes un problema:

- hoy ves una cosa
- manana alguien cambia un DTO
- pasado manana nadie recuerda cuando cambio ni como comparar la version anterior

Un contrato versionado sirve para:

- congelar el estado de la API en un momento concreto
- comparar cambios entre versiones
- detectar breaking changes
- generar clientes tipados
- documentar integraciones externas

Eso es mucho mas profesional que depender solo del Swagger runtime.

---

## 6. Que significa "contrato" en este contexto

"Contrato" significa:

"si tu frontend o integracion me llama con esta forma, yo respondo con esta otra forma".

Ejemplo mental:

si el frontend manda:

```json
{
  "customerId": 10,
  "items": [
    { "skuId": 1, "quantity": 2 }
  ]
}
```

el backend promete:

- que entiende esos campos
- que validara reglas sobre esos datos
- que respondera con una forma concreta
- que si algo sale mal devolvera errores con una estructura conocida

---

## 7. Que problema resuelve en este proyecto

Este sistema ya tiene varios consumidores y varias superficies:

- `admin-app`
- `storefront`
- `landing`
- posibles integraciones futuras

Sin contrato versionado aparecen problemas como:

- el frontend asume campos que ya no existen
- un DTO cambia y nadie lo nota hasta romper la UI
- una integracion externa depende de una respuesta que ya mutaste
- no hay forma facil de revisar si un PR rompe compatibilidad

---

## 8. Que se agrego en el proyecto

Ahora existe una exportacion versionada del contrato en:

- `backend/docs/openapi/arduino-store-api.v1.json`

Y un script para regenerarlo desde el mismo backend real:

```bash
cd backend
npm run openapi:export
```

Eso significa que el contrato exportado no es "inventado a mano".
Sale del mismo codigo Nest + Swagger decorators.

---

## 9. Como se genera tecnicamente

El flujo es este:

1. Nest carga `AppModule`
2. se aplica la misma configuracion del app
3. Swagger arma el documento OpenAPI
4. se escribe el JSON versionado en `backend/docs/openapi/`

En este proyecto lo hace:

- `backend/scripts/export-openapi.ts`

Y la configuracion compartida vive en:

- `backend/src/app.setup.ts`

---

## 10. Que deberias estudiar dentro del OpenAPI exportado

Si abres `arduino-store-api.v1.json`, fijate sobre todo en:

- `paths`: lista de endpoints
- `components.schemas`: DTOs y modelos expuestos
- `security`: autenticacion
- `responses`: status y errores

Si estudias eso bien, entiendes mucho del sistema sin leer aun todos los services internos.

---

## 11. Que no reemplaza OpenAPI

OpenAPI no reemplaza:

- reglas de negocio profundas
- decisiones transaccionales
- explicacion de dominio
- runbooks operativos

Por eso sigue haciendo falta documentacion complementaria como:

- `PLAN_MAESTRO_ENTERPRISE.md`
- `backend/docs/20_BACKEND_ACID_TRANSACCIONES_Y_CONCURRENCIA.md`
- `db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md`

---

## 12. Relacion con frontend

Un contrato OpenAPI versionado ayuda a frontend porque permite:

- alinear DTOs
- detectar cambios antes de romper pantallas
- generar clientes tipados en el futuro
- revisar diferencias entre una version y otra

Es decir: baja el acoplamiento informal entre frontend y backend.

---

## 13. Relacion con CI/CD

En una etapa mas madura, el contrato OpenAPI puede entrar a CI para:

- exportarse automaticamente
- compararse contra la version anterior
- alertar breaking changes
- publicarse como artifact o documentacion viva

Todavia no es el final del camino, pero ya dejaste la base correcta.

---

## 14. Resumen corto

Si quisieras resumirlo en una frase:

"Swagger es la cara visible de la API; OpenAPI es el contrato portable y versionable que te permite estudiar, comparar y gobernar la API sin depender de levantar el sistema en vivo." 
