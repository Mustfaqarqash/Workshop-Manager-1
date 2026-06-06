import { useListCustomers } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Search, Plus, ChevronRight, ChevronUp, ChevronDown, Building2, User } from "lucide-react";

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

export default function Customers() {
  const { t } = useTranslation(["customers", "common"]);
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const { data: customers, isLoading } = useListCustomers({ search, limit: 200 });

  function handleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  const sorted = useMemo(() => {
    if (!customers || !sortKey) return customers;
    return [...customers].sort((a: any, b: any) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [customers, sortKey, sortDir]);

  const sortProps = { sortKey, sortDir, onSort: handleSort };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{t("customers:title")}</h1>
          <p className="text-muted-foreground text-sm font-medium">{t("customers:subtitle")}</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm active:scale-95 transition-transform">
          <Plus className="w-4 h-4 me-2" />
          {t("customers:newCustomer")}
        </Button>
      </div>

      <div className="bg-card border border-border rounded-t-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md group">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder={t("customers:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-muted/50 h-9 text-sm focus-visible:ring-1 border-transparent focus-visible:border-primary font-mono transition-all"
          />
        </div>
        <div className="flex items-center gap-4 text-sm w-full sm:w-auto justify-end">
          {search && (
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground font-semibold" onClick={() => setSearch("")}>
              {t("common:actions.clear")}
            </Button>
          )}
          <div className="font-mono text-xs font-semibold text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border/50">
            {customers ? t("customers:recordsFound", { count: customers.length }) : "..."}
          </div>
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
                  <SortTh col="customerId" className="w-36 ps-6" {...sortProps}>{t("customers:table.clientId")}</SortTh>
                  <SortTh col="fullName" {...sortProps}>{t("customers:table.nameAccount")}</SortTh>
                  <SortTh col="phone" className="w-40" {...sortProps}>{t("customers:table.contact")}</SortTh>
                  <SortTh col="city" className="w-40" {...sortProps}>{t("customers:table.location")}</SortTh>
                  <SortTh col="isActive" className="w-32" {...sortProps}>{t("customers:table.status")}</SortTh>
                  <th className="px-4 py-2.5 w-16 pe-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {sorted?.map((customer, i) => (
                  <tr
                    key={customer.id}
                    onClick={() => setLocation(`/admin/customers/${customer.id}`)}
                    className="hover:bg-muted/50 transition-colors cursor-pointer group animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <td className="px-4 py-3.5 ps-6 font-mono font-bold text-foreground group-hover:text-primary transition-colors text-xs">
                      {customer.customerId}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-md bg-secondary/50 flex items-center justify-center shrink-0 border border-border/50 text-muted-foreground mt-0.5 group-hover:border-primary/30 group-hover:text-primary transition-colors">
                          {customer.customerType === 'company' ? <Building2 className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground group-hover:text-primary transition-colors">{customer.fullName}</span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] uppercase tracking-widest font-bold px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded-sm">
                              {t(`customers:customerType.${customer.customerType}`)}
                            </span>
                            {customer.companyName && (
                              <span className="text-xs font-medium text-muted-foreground truncate max-w-[200px]">
                                {customer.companyName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-muted-foreground font-medium text-xs">
                      {customer.phone}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground font-medium text-xs">
                      {customer.city || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {customer.isActive ? (
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold border-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          {t("customers:active")}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold border-0 bg-muted text-muted-foreground">
                          {t("customers:inactive")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-end pe-6">
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all inline-block rtl-mirror" />
                    </td>
                  </tr>
                ))}
                {(!sorted || sorted.length === 0) && (
                  <tr>
                    <td colSpan={6} className="h-64">
                      <div className="flex flex-col items-center justify-center h-full text-center animate-in zoom-in-95 duration-500">
                        <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                          <Users className="w-8 h-8 text-muted-foreground/50" />
                        </div>
                        <p className="text-lg font-bold text-foreground">{t("customers:empty.title")}</p>
                        <p className="text-sm font-medium text-muted-foreground mt-1 max-w-sm">{t("customers:empty.subtitle")}</p>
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
