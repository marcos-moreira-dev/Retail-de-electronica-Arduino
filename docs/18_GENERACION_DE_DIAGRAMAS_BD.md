# 18 Generacion De Diagramas BD

## Proposito

Este documento deja claro como generar dos tipos de diagrama sin mezclar niveles:

- diagrama conceptual del dominio
- diagrama logico oficial de la base PostgreSQL

La regla es simple:

- el conceptual se puede expresar con Mermaid
- el logico oficial debe salir del esquema real de PostgreSQL

---

## 1) Diagrama conceptual

## Fuente principal

- `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
- `db/docs/diagramas/modelo_conceptual_mermaid.mmd`

## Como verlo o renderizarlo

### Opcion A: Mermaid Live Editor

1. abre `db/docs/diagramas/modelo_conceptual_mermaid.mmd`
2. copia su contenido
3. pegalo en https://mermaid.live
4. exporta a `png` o `svg`

### Opcion B: Markdown compatible con Mermaid

1. abre el archivo en VS Code con extension Mermaid
2. renderiza la vista previa
3. exporta la imagen

## Que representa

Este diagrama muestra:

- entidades del negocio
- relaciones y cardinalidades
- atributos conceptuales principales

No pretende reflejar indices, tipos fisicos, triggers o detalles internos de PostgreSQL.

---

## 2) Diagrama logico oficial de la base de datos

## Fuente oficial

La fuente oficial no es Mermaid.

La fuente oficial es la base PostgreSQL generada por:

- `backend/prisma/schema.prisma`
- migraciones Prisma aplicadas
- esquema `public` real en PostgreSQL

## Como generarlo correctamente

### Paso 1. Levantar la base del proyecto

```bash
cd backend
docker compose up -d
npx prisma migrate deploy
```

Si quieres datos para contexto visual:

```bash
cd backend
npx prisma db seed
```

### Paso 2. Abrir pgAdmin y conectarte

Usa estos datos locales del proyecto:

- host: `localhost`
- port: `5433`
- database: `arduino_store`
- user: `arduino_user`
- password: `arduino_pass`

### Paso 3. Generar el ERD logico oficial

En pgAdmin 4, la ruta habitual es:

1. abrir la base `arduino_store`
2. abrir el schema `public`
3. usar `Tools -> ERD Tool`
4. agregar las tablas del schema
5. ordenar visualmente el diagrama
6. exportarlo como imagen o archivo de trabajo

## Por que este es el diagrama logico oficial

Porque sale de:

- relaciones reales
- PK/FK reales
- tablas reales
- estructura real ya materializada en PostgreSQL

No de una aproximacion dibujada a mano.

---

## 3) Orden recomendado de trabajo

1. leer `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md`
2. renderizar `db/docs/diagramas/modelo_conceptual_mermaid.mmd`
3. leer `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md`
4. levantar PostgreSQL
5. abrir pgAdmin
6. generar el diagrama logico oficial desde el schema real

---

## 4) Diferencia entre ambos diagramas

### Conceptual

- lenguaje del negocio
- relaciones principales
- explicacion didactica
- ideal para Mermaid

### Logico oficial

- tablas reales
- PK/FK reales
- columnas reales
- sale de PostgreSQL/pgAdmin

---

## 5) Conclusión

Si quieres una secuencia academica y profesional al mismo tiempo:

- usa Mermaid para el conceptual
- usa pgAdmin para el logico oficial

Ese es el camino correcto tambien para tu informe de normalizacion.
