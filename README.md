# AmmoDump

AmmoDump is a fully local, offline-first inventory/accountability desktop app for tracking:
- Ammunition balances by ammo type, container, and location
- Firearms and magazine assignments
- Supporting gear inventory
- Immutable audit history for all inventory changes

## Tech stack
- Electron + React + TypeScript + Vite
- TailwindCSS (lightweight components)
- Local backend: Node.js + Express
- Database: SQLite via Prisma ORM
- Validation: Zod
- Tests: Vitest
- Packaging: Electron Builder

## Prerequisites
- Node.js 20+
- npm 10+

## Install
```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Run (dev)
```bash
npm run dev
```
This starts:
- Vite UI (`http://localhost:5173`)
- Express API (`http://localhost:3001`)
- Electron desktop shell

## Build/package
```bash
npm run build
npm run package
```

## Database location
The app uses one SQLite file specified by `DATABASE_URL` in `.env`.
Default:
- `file:./ammo-dump.db`

Because all data and history are in this single file, the system is portable and offline-capable.

## Export/import
Use **Settings** page:
- Export Database: provide destination file path and click **Export DB**
- Import Database: provide source DB path and click **Import DB**

These operations copy/replace the SQLite file locally, no cloud dependencies.

## API overview
- `/api/health`
- `/api/calibers` CRUD (create/list in MVP)
- `/api/ammo-types` CRUD (create/list in MVP)
- `/api/locations` CRUD (create/list in MVP)
- `/api/containers` CRUD (create/list in MVP)
- `/api/ammo/balances`
- `/api/ammo/add`
- `/api/ammo/remove`
- `/api/ammo/move`
- `/api/ammo/load-magazines`
- `/api/ammo/unload-magazines`
- `/api/firearms` CRUD (create/list in MVP)
- `/api/firearms/:id/assign-magazine`
- `/api/gear` CRUD (create/list in MVP)
- `/api/gear/:id/adjust`
- `/api/history`
- `/api/history/:id`
- `/api/db/export`
- `/api/db/import`

## Verification commands
```bash
npm run prisma:migrate
npm run prisma:seed
npm test
npm run build
```

## Known limitations (MVP)
- Some CRUD endpoints provide create/list only in UI (edit/delete can be added quickly).
- Action UX uses inline forms rather than polished modal workflows.
- DB import currently replaces file directly; app restart recommended after import.

## Next improvements
1. Add full edit/delete flows and stronger permission/user labels.
2. Add richer filter UI for all History dimensions.
3. Add Playwright smoke tests for key user journeys.
