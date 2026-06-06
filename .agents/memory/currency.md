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

## Usage
```tsx
import { CurrencyConverter } from "@/components/currency-converter";
import { sarToJod } from "@/lib/currency";

// In reports.tsx: show JOD equivalent
<p>≈ JOD {sarToJod(amount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
```

## Placement
- Dashboard: added as a Card widget between KPI row and charts (grid with system status summary)
- Reports: added JOD equivalents under each SAR amount in financial cards + full JOD breakdown card panel
