# WorkshopOS

Mercedes-Benz diesel workshop management system (Vito/Sprinter/Atego specialist) — dual-app: Admin/Mechanic web + Customer mobile (Expo, not yet built).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/workshop-web run dev` — run the web app (Vite dev, port from env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite + wouter + Recharts + shadcn/ui
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/index.ts` — DB schema (10 tables)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `artifacts/api-server/src/routes/index.ts` — all API routes wired
- `artifacts/workshop-web/src/App.tsx` — all 16 web routes
- `artifacts/workshop-web/src/pages/admin/` — 12 admin pages
- `artifacts/workshop-web/src/pages/mechanic/` — 2 mechanic pages

## Architecture decisions

- Single `users` table for all roles (admin/mechanic/receptionist/customer) — role column distinguishes
- Auth: SHA256+salt → base64 token `userId:timestamp`, stored in localStorage
- Orval-generated hooks: params go DIRECTLY as first arg — never wrap in `{ params: {...} }`
- No emojis anywhere in UI; currency displayed as "JOD X.XXX" (3 decimal places — Jordanian fils)
- Status flow: new → under_inspection → awaiting_approval → in_repair → ready_for_testing → ready_for_delivery → delivered

## Product

WorkshopOS handles: vehicle intake wizard (4-step), work order lifecycle, per-vehicle-type inspection checklists (Vito/Sprinter/Atego), inventory/parts management, staff & payroll, financial reports, customer approval flow, oil change tracking.

## Dev Credentials (seed data)

- Admin: `0501000001` / `admin123`
- Mechanic: `0502000001` / `mech123`
- Customer: `0504000001` / `customer123`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Orval hooks: `useListWorkOrders({ search, limit: 50 })` NOT `useListWorkOrders({ params: { search, limit: 50 } })`
- `hashPassword` is exported from `artifacts/api-server/src/routes/auth.ts` and imported by other route files
- Do not run `pnpm dev` at workspace root — use workflows or `restart_workflow`
- `lowStock` param on `useListParts` filters parts below their `reorderPoint`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Customer mobile app (Expo) not yet built — next major milestone
