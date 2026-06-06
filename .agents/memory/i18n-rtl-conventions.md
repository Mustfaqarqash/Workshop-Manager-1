---
name: WorkshopOS i18n / RTL conventions
description: How Arabic translation, RTL layout, dates, numbers and currency are handled in artifacts/workshop-web
---

# WorkshopOS i18n / RTL conventions

Full EN/AR support is built with react-i18next. Switching language toggles `<html dir/lang>` via `applyDirection()` and loads the Cairo Arabic font.

## Namespaces
- 13 namespaces; shared strings live in `common` (status, actions, labels, roles, priority, currency, states, toast). Page namespaces (dashboard, intake, workOrders, customers, vehicles, inventory, staff, invoice, reports, mechanic) hold page-specific keys.
- EN and AR files must keep **identical key structure** — only values differ. Verify parity before considering translation work done.
- Dynamic data values map to template keys, e.g. `t(\`common:status.${wo.status}\`)`, `t(\`common:roles.${role}\`)`, `t(\`mechanic:checklist.${item}\`, { defaultValue: ... })`. Always provide a `defaultValue` fallback when the data value may not have a key.

## Dates / numbers / currency — keep Latin digits in Arabic
- **Decision:** Arabic mode uses Arabic month names but **Latin digits** (Western Arabic numerals), not Eastern Arabic numerals.
- **Why:** the UI design is mono/tabular-numeric and `replit.md` specifies currency as "SAR X,XXX"; Eastern digits would break alignment and the established numeric style.
- **How to apply:** format dates via `src/lib/format.ts` (`formatDate`/`formatDateTime`), which picks locale `"ar"`/`"en-GB"` but forces `numberingSystem: "latn"`. Never call `toLocaleDateString("en-GB")` directly in pages — use the helpers so the locale follows the language. Currency symbol comes from `t("common:currency")`, never a hardcoded "SAR".

## RTL CSS
- Use **logical** Tailwind utilities so layout mirrors automatically: `me/ms`, `pe/ps`, `start/end` (incl. absolute positioning and borders like `border-s-4`), `text-start/text-end`, `rounded-s/rounded-e`. Do NOT use physical `ml/mr/pl/pr/left/right/border-l/border-r/text-left/text-right` for directional layout.
- Directional arrow icons (ArrowRight/Left, ChevronRight/Left) get className `rtl-mirror` — a global CSS rule flips them under RTL.
- Leave `gap-*`, `space-x-*`, and non-directional borders alone.

## Untranslated by design
Brand "WorkshopOS", vehicle models (Vito/Sprinter/Atego), VIN/plate/engine numbers, raw numeric data.

## Subagent redesigns silently break i18n keys
- **Lesson:** when delegating UI work (esp. parallel DESIGN subagents), they frequently call `t("ns:some.key")` for keys that don't exist in the locale files, rendering raw dotted keys in the UI. Typecheck does NOT catch this (keys are plain strings).
- **How to detect reliably:** evaluate each locale object literal and resolve the dotted path. A grep on the *leaf* key name produces both false positives (same leaf in another sub-object) and false negatives. Working approach: strip `export default`, `eval("(" + body + ")")` each `en/<ns>.ts` + `ar/<ns>.ts`, extract `t("ns:dotted.path")` from changed files, and check `resolve(obj, path) !== undefined` for BOTH languages.
- Always add missing keys to EN and AR together to preserve parity.

## Exchange rate vs currency amount decimals
- The peg-rate badge in `currency-converter.tsx` shows `SAR_TO_JOD.toFixed(4)` (4 dp) on purpose — that is an exchange rate, NOT a money amount. The 3-decimal (fils) rule applies only to displayed JOD *amounts*. Do not "fix" the rate to 3 dp.

## Verification
- Inner pages redirect to `/login` without a session, so screenshots of authed pages aren't possible from preview — verify via `pnpm --filter @workspace/workshop-web run typecheck` + a clean browser console on fresh load instead.
- Transient HMR ReferenceErrors (e.g. "formatDate is not defined") during rapid edits are stale; confirm against the final reload timestamp, not mid-edit ones.
