# Runbook 03 - Storefront sin catalogo publicado

## Sintoma

- `GET /storefront/categories` o `GET /storefront/products` devuelve vacio

## Revisar primero

1. `categories.published`
2. `products.published`
3. `skus.published`
4. estados `active`
5. auditoria de cambios de catalogo

## Regla importante

Un SKU publico exige:

- categoria activa y publicada
- producto activo y publicado
- SKU activo y publicado

## Verificacion minima

- probar `GET /categories`, `GET /products`, `GET /skus` en admin
- probar `GET /storefront/categories`
- probar `GET /storefront/products/:id`
