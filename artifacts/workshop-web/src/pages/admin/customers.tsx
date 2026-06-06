import { useListCustomers } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Search, Plus, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";

type SortDir = "asc" | "desc";

function SortTh({
  col, children, sortKey, sortDir, onSort, className = "",
}: {
  col: string; children: React.ReactNode; sortKey: string | null;
  sortDir: SortDir; onSort: (k: string) => void; className?: string;
}) {
  const active = sortKey === col;
  return (
    <th className={`px-4 py-3 font-medium ${className}`}>
      <button
        onClick={() => onSort(col)}
        className="flex items-center gap-1 hover:text-foreground transition-colors w-full group/sort"
      >
        <span className="flex-1 text-start">{children}</span>
        <span className={`transition-opacity ${active ? "opacity-100 text-primary" : "opacity-0 group-hover/sort:opacity-40"}`}>
          {active && sortDir === "desc" ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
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
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("customers:title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("customers:subtitle")}</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm">
          <Plus className="w-4 h-4 me-2" />
          {t("customers:newCustomer")}
        </Button>
      </div>

      <div className="bg-card border border-border rounded-t-lg p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("customers:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-background h-9 text-sm focus-visible:ring-1 border-border/60 font-mono"
          />
        </div>
        <div className="text-xs font-semibold text-muted-foreground tracking-wider">
          {customers ? t("customers:recordsFound", { count: customers.length }) : "..."}
        </div>
      </div>

      <div className="flex-1 border border-t-0 border-border rounded-b-lg bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded" />)}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="text-xs text-muted-foreground uppercase tracking-wider font-semibold bg-muted/50 sticky top-0 z-10 backdrop-blur-sm border-b border-border">
                <tr>
                  <SortTh col="customerId" className="w-32" {...sortProps}>{t("customers:table.clientId")}</SortTh>
                  <SortTh col="fullName" {...sortProps}>{t("customers:table.nameAccount")}</SortTh>
                  <SortTh col="phone" {...sortProps}>{t("customers:table.contact")}</SortTh>
                  <SortTh col="city" {...sortProps}>{t("customers:table.location")}</SortTh>
                  <SortTh col="isActive" {...sortProps}>{t("customers:table.status")}</SortTh>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sorted?.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => setLocation(`/admin/customers/${customer.id}`)}
                    className="hover:bg-muted/50 transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3 font-mono font-bold text-foreground group-hover:text-primary transition-colors">
                      {customer.customerId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium">{customer.fullName}</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded">
                            {t(`customers:customerType.${customer.customerType}`)}
                          </span>
                          {customer.companyName && (
                            <span className="text-xs text-muted-foreground truncate max-w-[150px]">
                              {customer.companyName}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{customer.phone}</td>
                    <td className="px-4 py-3 text-muted-foreground">{customer.city || "—"}</td>
                    <td className="px-4 py-3">
                      {customer.isActive ? (
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800">
                          {t("customers:active")}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800/50 dark:text-zinc-400 dark:border-zinc-700/50">
                          {t("customers:inactive")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors inline-block rtl-mirror" />
                    </td>
                  </tr>
                ))}
                {(!sorted || sorted.length === 0) && (
                  <tr>
                    <td colSpan={6}>
                      <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                        <Users className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-base font-medium text-foreground">{t("customers:empty.title")}</p>
                        <p className="text-sm text-muted-foreground mt-1">{t("customers:empty.subtitle")}</p>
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
