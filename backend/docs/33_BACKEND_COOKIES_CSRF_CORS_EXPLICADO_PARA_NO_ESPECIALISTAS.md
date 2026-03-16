# Cookies, CSRF, Origin y CORS explicados facil

## 1. Para que sirve este documento

Este documento explica en lenguaje simple varios terminos de seguridad web que ahora ya forman parte del proyecto:

- cookie de sesion
- `HttpOnly`
- `SameSite`
- `Origin`
- `CORS`
- `CSRF`
- `Idempotency-Key`

La idea es que puedas leer el concepto, entender para que existe y saber como se esta aplicando en este backend sin necesidad de ser especialista en seguridad web.

---

## 2. Que cambiamos en el proyecto

Antes:

- `admin-app` y `storefront` guardaban el bearer token en `localStorage`
- el frontend luego reenviaba ese token en `Authorization`

Ahora:

- el backend emite una cookie de sesion `HttpOnly`
- el navegador manda esa cookie automaticamente en requests autenticados
- el frontend ya no persiste el token en `localStorage`
- el backend acepta bearer o cookie para facilitar una migracion gradual
- para requests sensibles con cookie, tambien validamos `Origin`

Esto sube el nivel de seguridad porque el navegador deja de exponer la sesion persistida a JavaScript del frontend como ocurria con `localStorage`.

---

## 3. Que es una cookie de sesion

Una cookie es un valor pequeño que el servidor manda al navegador.

Luego el navegador la reenvia automaticamente en requests futuros al mismo sitio.

En este proyecto la cookie sirve para mantener la sesion autenticada del usuario.

Ejemplo mental:

1. haces login
2. el backend responde "aqui tienes tu sesion"
3. el navegador guarda esa sesion en cookie
4. en el siguiente request el navegador la manda solo

---

## 4. Que significa `HttpOnly`

`HttpOnly` significa:

- la cookie si puede viajar entre navegador y servidor
- pero JavaScript del frontend no puede leerla con `document.cookie`

Eso reduce el daño de un XSS, porque aunque hubiera JavaScript malicioso en la pagina, le costaria mucho mas robar la sesion que si el token estuviera en `localStorage`.

---

## 5. Que significa `SameSite`

`SameSite` es una regla del navegador que decide cuando una cookie puede viajar si el request viene desde otro sitio.

En este proyecto usamos `SameSite=Strict`.

Eso significa, simplificado:

- si el request viene del mismo sitio del sistema, la cookie viaja
- si el request viene de otro sitio, la cookie se bloquea

Eso ayuda a reducir ataques CSRF.

---

## 6. Que es `Origin`

`Origin` es el origen web que hizo el request.

Incluye:

- protocolo
- host
- puerto

Ejemplos:

- `http://localhost:4200`
- `http://localhost:60246`
- `https://admin.midominio.com`

Cuando el backend ve un `Origin`, puede decidir si ese origen esta permitido o no.

---

## 7. Que es `CORS`

`CORS` es la politica que le dice al navegador si un frontend en un origen puede llamar a un backend en otro origen.

Ejemplo:

- frontend en `http://localhost:4200`
- backend en `http://localhost:3000`

El navegador no lo permite automaticamente.
El backend tiene que decir explicitamente "si, este origen esta permitido".

Por eso existe `CORS_ALLOWED_ORIGINS`.

---

## 8. Que es `CSRF`

`CSRF` significa, simplificado:

"otro sitio intenta hacer que tu navegador mande una accion autenticada sin que tu quieras".

Ejemplo mental:

1. tienes sesion abierta en tu sistema
2. visitas un sitio malicioso
3. ese sitio intenta disparar un `POST` a tu backend
4. si el navegador manda tu cookie, podria ejecutar una accion como si fueras tu

Por eso, cuando usamos cookies, hay que reforzar protecciones contra CSRF.

En este proyecto ahora usamos dos defensas practicas:

1. `SameSite=Strict`
2. validacion de `Origin` para requests mutables autenticados por cookie

---

## 9. Que es la validacion de `Origin`

El backend revisa el `Origin` en requests sensibles (`POST`, `PUT`, `PATCH`, `DELETE`) cuando detecta que la autenticacion viene por cookie.

Si el origen no esta en la lista permitida, responde `403`.

Eso quiere decir:

- un frontend legitimo del sistema si puede mutar datos
- una pagina externa no deberia poder reutilizar la cookie para disparar acciones peligrosas

---

## 10. Que es `Idempotency-Key`

Una `Idempotency-Key` es una llave que identifica una intencion unica de escritura.

Sirve para evitar duplicados cuando el usuario reintenta una accion por:

- doble clic
- timeout de red
- recarga del navegador
- retry automatico

Si el backend recibe otra vez la misma llave en la misma operacion, devuelve el resultado existente en vez de crear un duplicado.

Ya esta aplicado en:

- checkout web
- create sale
- add payment
- create purchase
- create order
- create return
- inventory adjustment
- create shipping

---

## 11. Como queda el modelo de sesion del proyecto

## Admin app

- login devuelve la sesion y el backend emite cookie `admin_session`
- el frontend ya no guarda el token en `localStorage`
- el frontend consulta `me` para rehidratar sesion
- logout revoca sesion en backend y limpia estado local

## Storefront

- login Google emite cookie `storefront_session`
- el frontend ya no guarda el token en `localStorage`
- el frontend consulta `me` para rehidratar sesion del comprador
- logout revoca sesion en backend y limpia estado local

---

## 12. Que variables importan en despliegue

Las mas importantes para este bloque son:

- `CORS_ALLOWED_ORIGINS`
- `CORS_ALLOW_CREDENTIALS`
- `CSRF_ORIGIN_CHECK_ENABLED`
- `CSRF_ALLOWED_ORIGINS`
- `JWT_SECRET`
- `STOREFRONT_CUSTOMER_JWT_SECRET`

Regla practica:

- los origenes reales del frontend deben estar permitidos
- si usas cookies entre origenes distintos, necesitas `credentials`
- en produccion no uses secretos placeholder

---

## 13. Lo que este modelo mejora

- reduce exposicion de sesion frente a JavaScript del frontend
- reduce riesgo de robo facil de token via `localStorage`
- reduce CSRF con `SameSite` + chequeo de `Origin`
- tolera reintentos sin crear duplicados en mutaciones criticas

---

## 14. Lo que aun no significa

Esto no significa que la seguridad este "terminada".

Todavia quedan mejoras posibles, por ejemplo:

- politica mas estricta de despliegue por ambiente
- revisiones mas finas de `CORS` en produccion
- endurecimiento adicional contra XSS
- runbooks de seguridad y rotacion de secretos
- export de contrato OpenAPI y gobierno formal de seguridad

Pero si significa que el sistema ya esta en un nivel bastante mejor que el modelo anterior basado en `localStorage` persistente.

---

## 15. Resumen corto

Si quisieras explicarlo en una frase:

"La sesion ya no vive guardada en `localStorage`; ahora vive sobre cookie HttpOnly, con defensa adicional contra CSRF validando el origen, y con idempotencia para que los retries no dupliquen operaciones criticas." 
