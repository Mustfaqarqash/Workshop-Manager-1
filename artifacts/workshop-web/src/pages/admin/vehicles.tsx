import { useListVehicles } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Car, Search, Filter, Plus, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type SortDir = "asc" | "desc";

function SortTh({
  col, children, sortKey, sortDir, onSort, className = "",
}: {
  col: string; children: React.ReactNode; sortKey: string | null;
  sortDir: SortDir; onSort: (k: string) => void; className?: string;
}) {
  const active = sortKey === col;
  return (
    <th className={`px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wider text-[11px] ${className}`}>
      <button
        onClick={() => onSort(col)}
        className="flex items-center gap-1 hover:text-foreground transition-colors w-full group/sort focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
      >
        <span className="flex-1 text-start">{children}</span>
        <span className={`transition-all duration-200 ${active ? "opacity-100 text-primary" : "opacity-0 group-hover/sort:opacity-40"}`}>
          {active && sortDir === "desc" ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </span>
      </button>
    </th>
  );
}

export default function Vehicles() {
  const { t } = useTranslation(["vehicles", "common"]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [, setLocation] = useLocation();

  const { data: vehicles, isLoading } = useListVehicles({
    search,
    ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    limit: 200,
  });

  function handleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  const sorted = useMemo(() => {
    if (!vehicles || !sortKey) return vehicles;
    return [...vehicles].sort((a: any, b: any) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [vehicles, sortKey, sortDir]);

  const sortProps = { sortKey, sortDir, onSort: handleSort };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{t("vehicles:title")}</h1>
          <p className="text-muted-foreground text-sm font-medium">{t("vehicles:subtitle")}</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm active:scale-95 transition-transform">
          <Plus className="w-4 h-4 me-2" />
          {t("vehicles:newIntake")}
        </Button>
      </div>

      <div className="bg-card border border-border rounded-t-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md group">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder={t("vehicles:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-muted/50 h-9 text-sm focus-visible:ring-1 border-transparent focus-visible:border-primary font-mono transition-all uppercase placeholder:normal-case"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px] h-9 text-xs font-bold tracking-wider bg-muted/50 border-transparent hover:bg-muted transition-colors">
              <Filter className="w-3.5 h-3.5 me-2 text-muted-foreground" />
              <SelectValue placeholder={t("vehicles:filterType")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs font-bold tracking-wide">{t("vehicles:allTypes")}</SelectItem>
              <SelectItem value="vito" className="text-xs font-bold tracking-wide">VITO</SelectItem>
              <SelectItem value="sprinter" className="text-xs font-bold tracking-wide">SPRINTER</SelectItem>
              <SelectItem value="atego" className="text-xs font-bold tracking-wide">ATEGO</SelectItem>
            </SelectContent>
          </Select>
          {vehicles && (
            <div className="font-mono text-xs font-semibold text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border/50">
              {vehicles.length} {t("common:labels.all")}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 border border-t-0 border-border rounded-b-xl bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-muted/50 sticky top-0 z-10 backdrop-blur-md border-b border-border shadow-sm">
                <tr>
                  <SortTh col="plate" className="w-40 ps-6 border-e border-border/30" {...sortProps}>{t("vehicles:table.plate")}</SortTh>
                  <SortTh col="type" className="ps-6" {...sortProps}>{t("vehicles:table.typeModel")}</SortTh>
                  <SortTh col="year" className="w-24" {...sortProps}>{t("vehicles:table.year")}</SortTh>
                  <SortTh col="customerId" {...sortProps}>{t("vehicles:table.owner")}</SortTh>
                  <SortTh col="currentMileage" className="w-32 text-end" {...sortProps}>{t("vehicles:table.mileage")}</SortTh>
                  <SortTh col="lastServiceDate" className="w-40 text-end" {...sortProps}>{t("vehicles:table.lastService")}</SortTh>
                  <th className="px-4 py-2.5 w-16 pe-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {sorted?.map((vehicle, i) => (
                  <tr
                    key={vehicle.id}
                    onClick={() => setLocation(`/admin/vehicles/${vehicle.id}`)}
                    className="hover:bg-muted/50 transition-colors cursor-pointer group animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <td className="px-4 py-3.5 ps-6 font-mono font-bold text-foreground group-hover:text-primary transition-colors text-sm tracking-widest bg-secondary/10 group-hover:bg-transparent border-e border-border/30">
                      {vehicle.plate}
                    </td>
                    <td className="px-4 py-3.5 ps-6">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] uppercase tracking-widest font-extrabold px-2 py-0.5 bg-foreground text-background rounded-sm shadow-sm">
                          {vehicle.type}
                        </span>
                        <span className="text-sm font-semibold text-foreground">{vehicle.subModel || t("vehicles:standard")}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-muted-foreground font-medium text-xs">{vehicle.year}</td>
                    <td className="px-4 py-3.5">
                      {vehicle.customer ? (
                        <span className="font-bold text-foreground group-hover:text-primary transition-colors">{vehicle.customer.fullName}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono text-muted-foreground tabular-nums text-xs font-medium">
                      {vehicle.currentMileage ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-bold text-foreground">{vehicle.currentMileage.toLocaleString()}</span>
                          <span className="text-[10px] uppercase tracking-wider">{t("vehicles:km")}</span>
                        </div>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono text-muted-foreground tabular-nums text-xs font-medium">
                      {vehicle.lastServiceDate ? formatDate(vehicle.lastServiceDate) : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-end pe-6">
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all inline-block rtl-mirror" />
                    </td>
                  </tr>
                ))}
                {(!sorted || sorted.length === 0) && (
                  <tr>
                    <td colSpan={7} className="h-64">
                      <div className="flex flex-col items-center justify-center h-full text-center animate-in zoom-in-95 duration-500">
                        <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                          <Car className="w-8 h-8 text-muted-foreground/50" />
                        </div>
                        <p className="text-lg font-bold text-foreground">{t("vehicles:empty.title")}</p>
                        <p className="text-sm font-medium text-muted-foreground mt-1 max-w-sm">{t("vehicles:empty.subtitle")}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
