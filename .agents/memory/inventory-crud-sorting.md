---
name: Inventory CRUD & Table Sorting
description: Patterns for CRUD dialogs and sortable table headers used across all list pages.
---

## CRUD Dialog form sync
**Rule:** Use `useEffect` (not `useMemo`) to sync form state when a dialog opens.

**Why:** `useMemo` is synchronous during render — calling `setState` inside it causes React errors ("Cannot read properties of null (reading 'useRef')"). `useEffect` runs after render.

```tsx
useEffect(() => {
  if (!open) return;
  setForm(part ? { name: part.name, ... } : EMPTY_FORM);
}, [open, part?.id]);
```

## Sortable Table Pattern
Each list page has a local `SortTh` component (not shared) + useMemo sort:

```tsx
function SortTh({ col, children, sortKey, sortDir, onSort, className="" }) {
  const active = sortKey === col;
  return (
    <th className={`px-4 py-3 font-medium ${className}`}>
      <button onClick={() => onSort(col)} className="flex items-center gap-1 hover:text-foreground w-full group/sort">
        <span className="flex-1 text-start">{children}</span>
        <span className={active ? "opacity-100 text-primary" : "opacity-0 group-hover/sort:opacity-40"}>
          {active && sortDir === "desc" ? <ChevronDown /> : <ChevronUp />}
        </span>
      </button>
    </th>
  );
}
```

Sort state + memoized sort:
```tsx
const [sortKey, setSortKey] = useState<string | null>(null);
const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

function handleSort(key: string) {
  if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
  else { setSortKey(key); setSortDir("asc"); }
}

const sorted = useMemo(() => {
  if (!data || !sortKey) return data;
  return [...data].sort((a: any, b: any) => {
    const av = a[sortKey] ?? ""; const bv = b[sortKey] ?? "";
    const cmp = typeof av === "number" && typeof bv === "number" ? av - bv
      : String(av).localeCompare(String(bv), undefined, { numeric: true });
    return sortDir === "asc" ? cmp : -cmp;
  });
}, [data, sortKey, sortDir]);
```

## Parts CRUD hooks
- `useCreatePart().mutate({ data: partInput })`
- `useUpdatePart().mutate({ id, data: partUpdate })`
- `useDeletePart().mutate({ id })`
- `queryClient.invalidateQueries({ queryKey: getListPartsQueryKey() })` — no params = invalidate all
