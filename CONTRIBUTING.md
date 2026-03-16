# Contributing

## General workflow

1. understand the affected module before editing
2. keep changes aligned with `PLAN_MAESTRO_ENTERPRISE.md`
3. prefer targeted refactors over broad rewrites
4. validate with build/tests for every touched surface
5. document non-obvious domain or infrastructure decisions

## Local commands

### Backend

```bash
cd backend
npm ci
npm run build
npm test
npm run test:integration
```

### Admin app

```bash
cd admin-app
npm ci
npm run build
npm test -- --watch=false
```

### Storefront

```bash
cd storefront
npm ci
npm run build
npm test -- --watch=false
```

### Landing

```bash
cd landing
npm ci
npm run verify
```

## Contribution rules

- do not commit secrets
- do not bypass auth, stock or inventory validations for convenience
- keep API changes documented
- add non-trivial comments where domain or infrastructure behavior is not obvious
- update docs when architecture or security posture changes

## Pull request checklist

- feature or fix follows existing domain rules
- builds pass in touched projects
- tests pass in touched projects
- docs updated if behavior changed
- no temporary files, logs or credentials are included
