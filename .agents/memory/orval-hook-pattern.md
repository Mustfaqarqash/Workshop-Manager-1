---
name: Orval hook call pattern
description: Generated React Query hooks pass params directly, NOT wrapped in { params: {...} }
---

## Rule

Orval-generated list hooks have signature: `useListFoo(params?: FooParams, options?: { query?: ... })`

The params go DIRECTLY as the first argument:

```tsx
// CORRECT
useListWorkOrders({ search, limit: 50 })
useListCustomers({ search: customerSearch, limit: 20 })
useListVehicles({ customerId: id, limit: 20 }, { query: { enabled: !!id } })
useGetFinancialReport()

// WRONG — DO NOT DO THIS
useListWorkOrders({ params: { search, limit: 50 } })
useGetFinancialReport({ params: {} })
```

**Why:** Orval generates the first argument as the flat params type (`ListWorkOrdersParams`), not an object with a `params` key. Wrapping in `{ params: {...} }` silently passes invalid params and the server ignores them (all records returned, no filtering).

**How to apply:** Any time you write `useListX(` or `useGetX(`, check the generated signature in `lib/api-client-react/src/generated/api.ts` — the first arg name is always `params`, never `{ params }`.
