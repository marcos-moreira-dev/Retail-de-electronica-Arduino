# Runbook 04 - Stock no cuadra

## Sintoma

- `GET /inventory/stock` no coincide con lo esperado por operacion

## Revisar primero

1. `inventory_movements`
2. compras recibidas
3. ventas cerradas
4. devoluciones
5. ajustes manuales
6. `audit_logs` y `requestId` del caso

## Regla base

El stock real se deriva por movimientos:

- `ENTRADA` suma
- `DEVOLUCION` suma
- `SALIDA` resta
- `AJUSTE` corrige

## Verificacion minima

- revisar movimientos del SKU por fecha
- revisar `reasonCode` y `createdById`
- validar si hubo ajuste manual reciente
