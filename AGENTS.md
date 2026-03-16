# AGENT GUIDELINES

This document outlines the conventions and practices for maintaining and extending the ElectroMakers GYE monorepo. It serves as a guide for automated agents and human contributors to ensure consistency, quality, and adherence to established patterns.

## 1. Build, Lint, and Test Commands

### Monorepo Root
-   **Install all dependencies:** `npm install` (run at root to install dependencies for all sub-projects if `package.json` was changed).

### Backend (`backend/`)
-   **Change directory:** `cd backend`
-   **Install dependencies:** `npm install` or `npm ci`
-   **Build project:** `npm run build`
-   **Run all unit tests:** `npm test`
-   **Run a single unit test file:** `npm test -- <path/to/file.spec.ts>` (e.g., `npm test -- src/auth/auth.service.spec.ts`)
-   **Run all integration tests:** `npm run test:integration`
-   **Run a single integration test file:** `npm run test:integration -- <path/to/file.integration-spec.ts>` (e.g., `npm run test:integration -- test/integration/orders.repository.integration-spec.ts`)
-   **Run Prisma migrations (dev):** `npx prisma migrate dev --name <migration_name>`
-   **Apply Prisma migrations:** `npx prisma migrate deploy`
-   **Generate Prisma client:** `npx prisma generate`
-   **Seed database:** `npx prisma db seed`
-   **Lint code:** `npm run lint`
-   **Export OpenAPI spec:** `npm run openapi:export` (requires a prior `npm run build`)
-   **Start dev server:** `npm run start:dev` or `npm run dev`

### Admin App (`admin-app/`)
-   **Change directory:** `cd admin-app`
-   **Install dependencies:** `npm install` or `npm ci`
-   **Build project:** `npm run build`
-   **Run all tests:** `npm test -- --watch=false`
-   **Run a single test file:** `npm test -- --watch=false --include="src/app/features/login/login-page.component.spec.ts"` (adjust path as needed, usually relative to `src/app/`)
-   **Lint code:** `npm run lint` (static TypeScript validation)
-   **Start dev server:** `npm start`

### Storefront (`storefront/`)
-   **Change directory:** `cd storefront`
-   **Install dependencies:** `npm install` or `npm ci`
-   **Build project:** `npm run build`
-   **Run all tests:** `npm test -- --watch=false`
-   **Run a single test file:** `npm test -- --watch=false --include="src/app/features/cart/cart-page.component.spec.ts"` (adjust path as needed, usually relative to `src/app/`)
-   **Lint code:** `npm run lint` (static TypeScript validation)
-   **Start dev server:** `npm start`

### Landing (`landing/`)
-   **Change directory:** `cd landing`
-   **Install dependencies:** `npm install` or `npm ci`
-   **Build/Verify project:** `npm run build` or `npm run verify`
-   **Lint code:** `npm run lint` (`astro check`)
-   **Start dev server:** `npm start`

## 2. Project Context for Resume

### Current State (V1 Closure)
-   The project consists of a NestJS Backend, Angular Admin App, Angular Storefront, and Astro Landing page.
-   The V1 is functionally complete. All major flows (Admin CRUD, Storefront Auth/Cart/Checkout, Public Catalog) work.
-   **CRITICAL:** Before running any verification or login flow, ensure PostgreSQL and the backend are really available:
    1.  Start database: `cd backend && docker compose up -d`
    2.  Apply migrations: `cd backend && npx prisma migrate deploy`
    3.  Seed demo data: `cd backend && npx prisma db seed`
    4.  Start backend: `cd backend && npm run start:dev`
-   If PostgreSQL is not available on `localhost:5433`, the backend will not boot and admin/storefront login will fail even if the frontend code is correct.
-   **Recent Fixes:**
    -   Added `ChangeDetectorRef.detectChanges()` in `account-overview-page.component.ts` and `account-addresses-page.component.ts` to fix UI not updating after loading data.
    -   Created Facades to desacople hotspots: `admin-order-detail-flow.facade.ts`, `admin-sale-detail-flow.facade.ts`, `storefront-checkout-flow.facade.ts`.
    -   Added `start:dev` alias in `backend/package.json` so the documented resume command matches the real backend script.
    -   Improved login error translation in `admin-app` and `storefront` so raw Angular `Http failure response ... 500` messages are replaced by actionable diagnostics.
    -   Improved backend startup logging so missing PostgreSQL reports a clear bootstrap error instead of leaving only a Prisma stack trace.

### Documentation Created
-   `docs/00_INDICE_DE_ESTUDIO.md` - Canonical reading path.
-   `docs/01_PRODUCTO_Y_ALCANCE.md` - Product, actors, scope and business rules.
-   `docs/02_ARQUITECTURA_GENERAL.md` - Overall system architecture and surface boundaries.
-   `docs/03_BACKEND_DOMINIO_Y_API.md` - Backend structure, contracts and domain behavior.
-   `docs/04_ADMIN_APP_OPERACION_Y_UX.md` - Admin surface, UX criteria and operational patterns.
-   `docs/05_STOREFRONT_Y_CHECKOUT.md` - Storefront, auth, cart and checkout flow.
-   `docs/06_LANDING_Y_CAPA_COMERCIAL.md` - Landing goals, SEO role and remaining QA.
-   `docs/07_BASE_DE_DATOS_Y_REGLAS_DE_NEGOCIO.md` - Data model and cross-cutting domain rules.
-   `docs/08_SEGURIDAD_SESIONES_Y_AUTORIZACION.md` - Security baseline and auth separation.
-   `docs/09_PRUEBAS_CI_Y_VERIFICACION.md` - Tests, CI and manual verification strategy.
-   `docs/10_OPERACION_LOCAL_Y_RUNBOOKS.md` - Local startup, diagnosis and runbook entry points.
-   `docs/11_CONVENCIONES_DE_CODIGO_Y_DOCUMENTACION_DIDACTICA.md` - Coding standards and didactic comment policy.
-   `docs/12_PAGOS_E_INTEGRACIONES_EXTERNAS.md` - External integrations and future payment model.
-   `docs/13_CIERRE_V1_Y_ROADMAP_V1X.md` - Closure status and V1.x roadmap.
-   `docs/14_MANUAL_USUARIO_FINAL.md` - End-user manual with screenshots.
-   `docs/15_MODELO_CONCEPTUAL_DEL_DOMINIO.md` - Conceptual domain model for future Mermaid diagrams.
-   `docs/16_NORMALIZACION_Y_DISENO_LOGICO_3FN.md` - 3NF report and logical design guidance.
-   `docs/17_PUBLICACION_GITHUB_Y_RENDER.md` - GitHub and Render publication guide.
-   `docs/18_GENERACION_DE_DIAGRAMAS_BD.md` - Official generation path for conceptual and logical DB diagrams.
-   `docs/90_ARCHIVO_LEVANTAMIENTO_INICIAL/` - Historical input material kept as archive, not as the main canonical route.

### Key Configurations
-   **Backend Secrets:** Check `backend/.env` for `JWT_SECRET` and `STOREFRONT_CUSTOMER_JWT_SECRET`.
-   **Backend Database:** Default project database is `localhost:5433`; this normally comes from `cd backend && docker compose up -d`.
-   **Storefront Google Auth:** Check `storefront/public/runtime-config.js` for `GOOGLE_CLIENT_ID`.
-   **Demo Credentials:** `admin / admin123` (Backend must be running and seeded).

## 3. Code Style Guidelines

### General Principles
-   **Clarity over cleverness:** Code should be easy to understand by humans.
-   **Consistency:** Follow existing patterns within each sub-project.
-   **Modularity:** Prefer small, focused functions/classes/components.
-   **Testability:** Design code to be easily testable, favoring pure functions where possible.
-   **Security Mindset:** Always consider potential security implications of changes.

### Naming Conventions
-   **Files/Folders:** `kebab-case` (e.g., `my-component.component.ts`, `my-feature/`)
-   **Classes/Interfaces/Types/Enums:** `PascalCase` (e.g., `MyClass`, `IUser`, `AdminRoleName`)
-   **Variables/Functions:** `camelCase` (e.g., `myVariable`, `myFunction()`)
-   **Constants (global):** `SCREAMING_SNAKE_CASE` (e.g., `ADMIN_NAVIGATION`)

### Typing (TypeScript)
-   **Explicit Typing:** Always prefer explicit types over implicit `any`.
-   **DTOs/Models:** Define clear DTOs and models for API contracts and domain entities.
-   **Utility Types:** Use TypeScript utility types (e.g., `Partial<T>`, `Pick<T, K>`) for flexible typing.
-   **`any` Usage:** Avoid `any` except in very specific cases (e.g., third-party library interfaces where types are unknown or in transformation functions where the input/output type is deliberately flexible and handled dynamically). When used, document why.

### Imports
-   **Order:** Prefer organizing imports as follows:
    1.  Node.js built-in modules
    2.  Third-party libraries (e.g., `@nestjs/common`, `rxjs`, `@angular/core`)
    3.  Monorepo shared modules (e.g., `../../common/auth/...`)
    4.  Local module imports (e.g., `./my-local-module`)
-   **Relative Paths:** Use relative paths for local module imports.
-   **Absolute Paths:** Can be used for shared utilities/modules across the monorepo if configured (e.g. `src/shared/`, `src/core/`).

### Error Handling
-   **Centralized Messaging:** Use utility functions like `resolveAdminApiErrorMessage` / `resolveApiErrorMessage` to standardize user-facing error messages.
-   **Custom Exceptions:** Use custom exceptions (e.g., `DomainStateConflictError`) for specific domain errors, mapping them to appropriate HTTP status codes in controllers.
-   **API Errors:** Ensure API responses for errors are consistent (e.g., `ok: false`, `errorCode`, `message`).
-   **Frontend UX:** Provide clear feedback to the user on errors, avoiding cryptic messages. Handle loading and error states explicitly in components.
-   **Visible Copy Rule:** Any text rendered in `admin-app` or `storefront` must speak in business/domain language (`cuenta`, `pedido`, `compra`, `operacion`, `catalogo`) and must never expose infrastructure terms like `backend`, `API`, `PostgreSQL`, `seed`, `500`, config file paths, or similar internals.

### Comments and Documentation
-   **`Javadoc`-equivalent comments:** For classes, methods, and complex functions that implement non-trivial domain logic, infrastructure concerns, or architectural decisions, provide detailed comments.
-   **READMEs:** Keep `README.md` files updated for each project, and ensure high-level architectural decisions are reflected in root-level documentation files like `PLAN_MAESTRO_ENTERPRISE.md`.

### Frontend Specific (Angular)
-   **Components:** Favor smaller, focused components. When components grow large, consider extracting logic into:
    -   **Facades:** For orchestrating API calls, state management, and complex business logic.
    -   **Services:** For reusable utility functions or domain-specific logic.
    -   **Pipes:** For formatting data.
-   **State Management:** Use Angular Signals (or Observables with RxJS) for reactive state. Manage loading and error states explicitly.
-   **Forms:** Prefer Reactive Forms for complex forms with validation.
-   **Change Detection:** Understand when to use `ChangeDetectorRef.detectChanges()` (e.g., after asynchronous operations outside Angular's zone).
-   **Microcopy:** `storefront` should sound commercial, clear and trustworthy; `admin-app` should sound operational, direct and sober. Diagnostics about infrastructure belong in docs, logs, or support notes, not in the rendered UI.

### Backend Specific (NestJS)
-   **Modularity:** Maintain clear boundaries between modules.
-   **Layers:** Adhere to controller-service-repository pattern (API, Application, Infrastructure).
-   **Prisma:** Use Prisma for database interactions. Ensure migrations are managed and generated.
-   **Transactions:** Employ `prisma.$transaction` and `runSerializableTransactionWithRetry` for critical, concurrent operations.
-   **Idempotency:** Implement idempotency keys for critical write operations to prevent duplicates.
