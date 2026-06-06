---
name: SAR/JOD Currency Conversion
description: Fixed-rate SAR↔JOD conversion utilities and widget locations.
---

## Rate
1 SAR = 0.709/3.75 JOD ≈ 0.1891 (pegged currencies via USD)
1 JOD = 3.75/0.709 SAR ≈ 5.289

## Files
- `artifacts/workshop-web/src/lib/currency.ts` — `sarToJod()`, `jodToSar()`, `SAR_TO_JOD`, `JOD_TO_SAR`
- `artifacts/workshop-web/src/components/currency-converter.tsx` — interactive bidirectional widget; supports `compact` and full `Card` modes

## Display convention
JOD is the **primary** display currency throughout the app. Prices are stored as SAR in the DB; conversion happens at the display layer using `sarToJod()`. Use 3 decimal places (fils) for all monetary output.

```tsx
import { sarToJod } from "@/lib/currency";
// Display: {sarToJod(sarAmount).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
// or use the helper:
import { formatPrice } from "@/lib/currency";
// formatPrice(sarAmount) → "JOD X.XXX"
```

## What was changed (display layer only)
- `en/common.ts` currency: "JOD", `ar/common.ts` currency: "د.أ"
- dashboard `fmtJOD` helper (was `fmtSAR`), + import sarToJod
- reports: primary KPI amounts + chart tooltip/Y-axis use sarToJod; JOD breakdown panel removed (redundant)
- invoice `fmt()` uses sarToJod (3 dp)
- work-order-detail: all 6 cost fields use sarToJod
- customer-detail: totalSpend + actualCost use sarToJod
- staff: baseSalary card uses sarToJod
- staff-detail: revenueGenerated, baseSalary, salary table use sarToJod
- inventory: buyPrice/sellPrice table display uses sarToJod

## Widget
- `CurrencyConverter` in reports page (standalone, for ad-hoc conversion)
