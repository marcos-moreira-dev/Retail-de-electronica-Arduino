# Security Policy

## Scope

This repository contains:

- `backend` (NestJS + Prisma + PostgreSQL)
- `admin-app` (Angular backoffice)
- `storefront` (Angular ecommerce)
- `landing` (Astro marketing site)

Security issues may affect:

- authentication and authorization
- payments, orders, inventory and returns
- personally identifiable information
- cookies, CORS, CSRF and session handling
- infrastructure, secrets and CI/CD

## Reporting a vulnerability

If you discover a security vulnerability, do not open a public issue with exploit details.

Use a private reporting channel agreed by the project owners and include:

1. affected module or path
2. reproduction steps
3. impact and worst-case scenario
4. screenshots, requests or logs when useful
5. mitigation ideas if you have them

## Secret handling rules

- Never commit `.env` files with real credentials.
- Never commit OAuth client secrets, database passwords or production tokens.
- Use environment variables for secrets.
- Rotate any credential immediately if it was ever committed or shared insecurely.

## Session and browser security

The current security baseline uses:

- HttpOnly session cookies
- origin checks for cookie-authenticated writes
- CORS allowlists
- idempotency keys for critical mutations

Relevant explanation document:

- `backend/docs/33_BACKEND_COOKIES_CSRF_CORS_EXPLICADO_PARA_NO_ESPECIALISTAS.md`

## Operational expectations

- keep dependencies updated
- review auth and inventory-sensitive flows carefully
- prefer least privilege for roles and environments
- treat security fixes as priority work, not backlog decoration
