# 00 Indice De Estudio

## Proposito

Este directorio es la ruta canonica para estudiar y mantener el proyecto.

La idea no es acumular notas sueltas, sino dejar un recorrido claro para que puedas:

- entender el producto y el dominio
- reconstruir una arquitectura parecida desde cero
- operar el sistema localmente sin depender de memoria oral
- mantener el codigo con criterio tecnico y de negocio

## Ruta principal de lectura

1. `docs/01_PRODUCTO_Y_ALCANCE.md`
2. `docs/02_ARQUITECTURA_GENERAL.md`
3. `docs/03_BACKEND_DOMINIO_Y_API.md`
4. `docs/04_ADMIN_APP_OPERACION_Y_UX.md`
5. `docs/05_STOREFRONT_Y_CHECKOUT.md`
6. `docs/06_LANDING_Y_CAPA_COMERCIAL.md`
7. `docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md`
8. `docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md`
9. `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
10. `docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md`
11. `docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md`
12. `docs/12_PAGOS_E_INTEGRACIONES_EXTERNAS.md`
13. `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
14. `docs/14_MANUAL_USUARIO_FINAL.md`
15. `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
16. `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`
17. `docs/17_PUBLICACION_GITHUB_Y_RENDER.md`
18. `docs/18_GENERACION_DE_DIAGRAMAS_BD.md`

## Lectura segun objetivo

### Si quieres entender el proyecto rapido

1. `README.md`
2. `docs/01_PRODUCTO_Y_ALCANCE.md`
3. `docs/02_ARQUITECTURA_GENERAL.md`
4. `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md`
5. `docs/14_MANUAL_USUARIO_FINAL.md`
6. `docs/18_GENERACION_DE_DIAGRAMAS_BD.md`

### Si quieres aprender a construir el backend desde cero

1. `docs/01_PRODUCTO_Y_ALCANCE.md`
2. `docs/03_BACKEND_DOMINIO_Y_API.md`
3. `docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md`
4. `docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md`
5. `backend/docs/openapi/README.md`
6. `backend/docs/openapi/arduino-store-api.v1.json`
7. `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
8. `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`
9. `docs/18_GENERACION_DE_DIAGRAMAS_BD.md`

### Si quieres aprender a construir los frontends

1. `docs/02_ARQUITECTURA_GENERAL.md`
2. `docs/04_ADMIN_APP_OPERACION_Y_UX.md`
3. `docs/05_STOREFRONT_Y_CHECKOUT.md`
4. `docs/06_LANDING_Y_CAPA_COMERCIAL.md`
5. `docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md`
6. `docs/14_MANUAL_USUARIO_FINAL.md`

### Si quieres aprender a operarlo y mantenerlo

1. `docs/09_PRUEBAS_CI_Y_VERIFICACION.md`
2. `docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md`
3. `SECURITY.md`
4. `CONTRIBUTING.md`
5. `docs/17_PUBLICACION_GITHUB_Y_RENDER.md`
6. `docs/18_GENERACION_DE_DIAGRAMAS_BD.md`

## Fuentes complementarias que siguen siendo utiles

- `PLAN_MAESTRO_ENTERPRISE.md`: backlog mayor, criterios de madurez y decisiones de priorizacion
- `AGENTS.md`: convenciones operativas para agentes y continuidad tecnica
- `db/docs/DATABASE.md`: mapa de base de datos
- `db/docs/35_DICCIONARIO_DE_DATOS_ENTERPRISE.md`: detalle amplio de entidades, enums y sensibilidad
- `backend/docs/runbooks/*.md`: diagnosticos operativos puntuales
- `docs/90_ARCHIVO_LEVANTAMIENTO_INICIAL/`: material historico de levantamiento usado como insumo, no como fuente canonica principal
- `db/docs/diagramas/modelo_conceptual_mermaid.mmd`: fuente Mermaid del modelo conceptual

## Como leer este proyecto como "libro abierto"

- `01-03`: negocio, arquitectura y backend
- `04-06`: superficies de producto
- `07-08`: datos y seguridad
- `09-10`: calidad y operacion
- `11`: estilo de codigo y documentacion didactica
- `12-13`: integraciones futuras y cierre real
- `14-18`: manual, modelo conceptual, 3FN, publicacion y diagramas

## Regla de oro

Si un documento fuera de esta secuencia contradice esta ruta principal, la fuente de verdad pasa a ser esta carpeta `docs/` y el conflicto debe resolverse, no ignorarse.
