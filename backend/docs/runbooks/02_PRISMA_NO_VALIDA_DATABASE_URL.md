# Runbook 02 - Prisma no valida por DATABASE_URL

## Sintoma

- `npx prisma validate` falla con `Environment variable not found: DATABASE_URL`

## Causa tipica

Con `prisma.config.ts`, Prisma ya no depende del mismo flujo de carga que antes.

## Revisar primero

1. archivo `.env`
2. `prisma.config.ts`
3. variable `DATABASE_URL` en shell actual

## Comando util

```bash
cmd /c "set DATABASE_URL=postgresql://arduino_user:arduino_pass@localhost:5432/arduino_store?schema=public&& npx prisma validate"
```

## Verificacion minima

- `npx prisma validate`
- `npx prisma generate`
- `npm run build`
