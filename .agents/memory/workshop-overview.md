---
name: Workshop app overview
description: WorkshopOS — Mercedes diesel workshop management system. Stack, credentials, routes, status flow.
---

## Product

WorkshopOS — Mercedes-Benz diesel specialist (Vito/Sprinter/Atego). Two apps sharing one backend:
1. Admin & Mechanic Web App — React/Vite at `/`
2. Customer Mobile App — Expo (NOT YET BUILT as of 2026-06-01)

## Credentials (dev/seed data)

- Admin: phone `0501000001`, password `admin123`
- Mechanic: phone `0502000001`, password `mech123`
- Customer: phone `0504000001`, password `customer123`

## Auth

SHA256+salt → base64 token `userId:timestamp`. Token stored in localStorage. Role determines routing (admin/receptionist → `/admin/*`, mechanic → `/mechanic/*`).

## Work Order Status Flow

`new → under_inspection → awaiting_approval → in_repair → ready_for_testing → ready_for_delivery → delivered` (cancel at any stage)

Customer approval happens at `awaiting_approval` stage — `customerApprovalStatus` field on work order.

## Key Architecture

- Single `users` table for ALL roles (admin/mechanic/receptionist/customer) — role column distinguishes
- DB: Drizzle ORM + PostgreSQL
- API codegen: Orval from OpenAPI spec (`lib/api-spec/openapi.yaml`)
- Codegen command: `pnpm --filter @workspace/api-spec run codegen`
- `hashPassword` exported from `artifacts/api-server/src/routes/auth.ts`

## Web App Pages (all complete as of 2026-06-01)

Admin: dashboard, work-orders, work-order-detail, customers, customer-detail, vehicles, vehicle-detail, staff, staff-detail, inventory, reports, intake (4-step wizard)
Mechanic: dashboard, task-detail (full inspection checklist per vehicle type)

## Vehicle-type Inspection Checklists

Defined in `mechanic/task-detail.tsx` — Vito/Sprinter/Atego each have tailored item lists. Sprinter has extras (rear_differential, sliding_door, etc.), Atego has truck-specific (air brakes, adblue, tachograph).
