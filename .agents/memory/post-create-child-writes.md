---
name: Post-create child writes in create wizards
description: How to persist child entities that need a parent id (parts, inspections) from within a create wizard, and why retries must be idempotent.
---

# Post-create child writes

In WorkshopOS, the work-order creation wizard (admin/intake.tsx) also lets staff add
parts and log an inspection (checklist + diagnosis/repair notes) — capabilities that
otherwise live on the mechanic task-detail page.

Parts (`POST /work-orders/:id/parts`) and inspections (`POST /inspections`) both need
an existing `workOrderId`. So during the wizard they are collected in local React
state, and `handleSubmit` runs them in sequence AFTER the order is created:
create order → POST each part → POST one inspection → navigate to the order.

**Rule:** make this sequence idempotent on retry. The order id (and orderNumber) is
held in a `useRef`; on a second submit after a partial failure we reuse it instead of
creating a duplicate order. Successfully-written parts are removed from the pending
list as they post, and a `useRef` flag marks the inspection done. On catch, if the
order already exists, navigate to it with a "created, but some details failed" toast
rather than silently keeping the user on the wizard.

**Why:** without this, a failure in any follow-up write left the user on the wizard
with full local state; retrying re-created the whole order (and re-added parts),
producing duplicates and inconsistent persisted state. Flagged in code review.

**How to apply:** any time a create flow batches dependent child writes after the
parent, track the created parent id and per-child success outside the create call so
retries only finish what failed.
