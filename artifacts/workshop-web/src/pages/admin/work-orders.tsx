import { useListWorkOrders, useCustomerApproveWorkOrder, getListWorkOrdersQueryKey } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, ChevronRight, ClipboardList, CheckCircle2, XCircle, Clock, ChevronUp, ChevronDown } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-secondary text-secondary-foreground border-secondary/50",
  under_inspection: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  awaiting_approval: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  in_repair: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  ready_for_testing: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  ready_for_delivery: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  delivered: "bg-muted text-muted-foreground border-muted-foreground/20",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
};

const PRIORITY_COLORS: Record<string, string> = {
  normal: "text-muted-foreground font-medium",
  urgent: "text-amber-600 dark:text-amber-500 font-bold",
  vip: "text-primary font-bold",
};

const PRIORITY_ORDER: Record<string, number> = { vip: 0, urgent: 1, normal: 2 };

const STATUS_TABS = [
  { labelKey: "tabs.all", value: "" },
  { labelKey: "tabs.needsApproval", value: "awaiting_approval" },
  { labelKey: "tabs.inRepair", value: "in_repair" },
  { labelKey: "tabs.ready", value: "ready_for_delivery" },
  { labelKey: "tabs.delivered", value: "delivered" },
];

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

export default function WorkOrders() {
  const { t } = useTranslation(["workOrders", "common"]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const approveOrder = useCustomerApproveWorkOrder();

  const params: Record<string, any> = { search, limit: 200 };
  if (statusFilter) params.status = statusFilter;

  const { data: workOrders, isLoading } = useListWorkOrders(params);

  const { data: pendingApprovals } = useListWorkOrders(
    { status: "awaiting_approval" as any, limit: 100 },
    { query: { queryKey: getListWorkOrdersQueryKey({ status: "awaiting_approval" as any, limit: 100 }) } }
  );
  const pendingCount = pendingApprovals?.length ?? 0;

  function handleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  const sorted = useMemo(() => {
    if (!workOrders) return workOrders;
    const data = [...workOrders];
    if (!sortKey) return data;
    return data.sort((a: any, b: any) => {
      let av: any, bv: any;
      if (sortKey === "priority") { av = PRIORITY_ORDER[a.priority] ?? 99; bv = PRIORITY_ORDER[b.priority] ?? 99; }
      else if (sortKey === "customerName") { av = a.customer?.fullName ?? ""; bv = b.customer?.fullName ?? ""; }
      else { av = a[sortKey] ?? ""; bv = b[sortKey] ?? ""; }
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [workOrders, sortKey, sortDir]);

  const sortProps = { sortKey, sortDir, onSort: handleSort };

  const handleQuickApprove = (e: React.MouseEvent, woId: number) => {
    e.stopPropagation();
    approveOrder.mutate({ id: woId, data: { approved: true, rejectionReason: "" } as any }, {
      onSuccess: () => {
        toast({ title: t("workOrders:toast.approved") });
        queryClient.invalidateQueries({ queryKey: getListWorkOrdersQueryKey(params) });
        queryClient.invalidateQueries({ queryKey: getListWorkOrdersQueryKey({ status: "awaiting_approval" as any, limit: 100 }) });
      },
      onError: () => toast({ title: t("workOrders:toast.approvalFailed"), variant: "destructive" }),
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{t("workOrders:title")}</h1>
          <p className="text-muted-foreground text-sm font-medium">{t("workOrders:subtitle")}</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm active:scale-95 transition-transform">
          <Plus className="w-4 h-4 me-2" />
          {t("workOrders:newIntake")}
        </Button>
      </div>

      {pendingCount > 0 && !statusFilter && !search && (
        <div
          className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-5 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer hover:bg-amber-500/15 transition-all dark:bg-amber-500/5 dark:border-amber-500/20 group animate-in slide-in-from-top-2 duration-300"
          onClick={() => setStatusFilter("awaiting_approval")}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-500 group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-amber-700 dark:text-amber-400 text-sm tracking-tight">
                {t("workOrders:banner.waiting", { count: pendingCount })}
              </p>
              <p className="text-xs text-amber-600/80 dark:text-amber-500/70 font-medium">{t("workOrders:banner.description")}</p>
            </div>
          </div>
          <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white font-bold tracking-wide shrink-0 text-xs w-full sm:w-auto shadow-sm shadow-amber-500/20">
            {t("workOrders:banner.viewPending")}
          </Button>
        </div>
      )}

      <div className="flex gap-2 flex-wrap shrink-0">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3.5 py-1.5 rounded-md text-[11px] font-bold tracking-wider uppercase transition-all duration-200 border ${
              statusFilter === tab.value
                ? "bg-foreground text-background border-foreground shadow-md"
                : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
            }`}
          >
            {t(`workOrders:${tab.labelKey}`)}
            {tab.value === "awaiting_approval" && pendingCount > 0 && (
              <span className={`ms-2 px-1.5 py-0.5 rounded-sm text-[10px] font-extrabold ${
                statusFilter === "awaiting_approval" ? "bg-background/20 text-background" : "bg-amber-500 text-white"
              }`}>
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-t-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md group">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder={t("workOrders:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-muted/50 h-9 text-sm focus-visible:ring-1 border-transparent focus-visible:border-primary font-mono transition-all"
          />
        </div>
        <div className="flex items-center gap-4 text-sm w-full sm:w-auto justify-end">
          {(search || statusFilter) && (
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground font-semibold" onClick={() => { setSearch(""); setStatusFilter(""); }}>
              {t("workOrders:clearFilters")}
            </Button>
          )}
          {workOrders && (
            <div className="font-mono text-xs font-semibold text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border/50">
              {workOrders.length} {t("common:labels.all")}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 border border-t-0 border-border rounded-b-xl bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-muted/50 sticky top-0 z-10 backdrop-blur-md border-b border-border shadow-sm">
                <tr>
                  <SortTh col="orderNumber" className="w-36 ps-6" {...sortProps}>{t("workOrders:table.orderId")}</SortTh>
                  <SortTh col="customerName" {...sortProps}>{t("workOrders:table.customer")}</SortTh>
                  <th className="px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">{t("workOrders:table.vehicle")}</th>
                  <SortTh col="priority" className="w-28" {...sortProps}>{t("workOrders:table.priority")}</SortTh>
                  <SortTh col="status" className="w-40" {...sortProps}>{t("workOrders:table.status")}</SortTh>
                  <SortTh col="createdAt" className="w-32 text-end" {...sortProps}>{t("workOrders:table.date")}</SortTh>
                  <th className="px-4 py-2.5 w-24 pe-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {sorted?.map((wo, i) => {
                  const needsApproval = wo.status === "awaiting_approval";
                  return (
                    <tr
                      key={wo.id}
                      onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                      className={`group cursor-pointer transition-colors animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both ${
                        needsApproval 
                          ? "bg-amber-500/5 hover:bg-amber-500/10" 
                          : "hover:bg-muted/50"
                      }`}
                      style={{ animationDelay: `${i * 30}ms` }}
                    >
                      <td className="px-4 py-3.5 ps-6 font-mono font-bold text-foreground group-hover:text-primary transition-colors">
                        {wo.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-foreground">{wo.customer?.fullName || "—"}</span>
                          {needsApproval && (
                            <span className="text-[10px] text-amber-600 dark:text-amber-500 font-bold uppercase tracking-wider bg-amber-500/10 w-fit px-1.5 rounded-sm">
                              {t("workOrders:table.awaitingResponse")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold tracking-wider px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded-sm border border-border/50 w-fit">
                            {wo.vehicle?.plate || "—"}
                          </span>
                          <span className="text-muted-foreground font-medium capitalize text-xs truncate max-w-[140px]">
                            {wo.vehicle?.type} {wo.vehicle?.subModel}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`text-[10px] uppercase tracking-widest ${PRIORITY_COLORS[wo.priority as string] || "text-muted-foreground"}`}>
                          {t(`common:priority.${wo.priority}`)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold border-0 shadow-sm ${STATUS_COLORS[wo.status] ?? "bg-muted text-muted-foreground"}`}
                        >
                          {t(`common:status.${wo.status}`)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-end text-muted-foreground text-xs font-mono font-medium">
                        {formatDate(wo.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-end pe-6" onClick={(e) => e.stopPropagation()}>
                        {needsApproval ? (
                          <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                              onClick={(e) => handleQuickApprove(e, wo.id)}
                              disabled={approveOrder.isPending}
                              title={t("workOrders:list.approve")}
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-500/10"
                              onClick={(e) => { e.stopPropagation(); setLocation(`/admin/work-orders/${wo.id}`); }}
                            >
                              <XCircle className="w-5 h-5" />
                            </Button>
                          </div>
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all inline-block rtl-mirror" />
                        )}
                      </td>
                    </tr>
                  );
                })}
                {sorted?.length === 0 && (
                  <tr>
                    <td colSpan={7} className="h-64">
                      <div className="flex flex-col items-center justify-center h-full text-center animate-in zoom-in-95 duration-500">
                        <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                          <ClipboardList className="w-8 h-8 text-muted-foreground/50" />
                        </div>
                        <p className="text-lg font-bold text-foreground">
                          {statusFilter === "awaiting_approval" ? t("workOrders:empty.noApprovalTitle") : t("workOrders:empty.noOrdersTitle")}
                        </p>
                        <p className="text-sm font-medium text-muted-foreground mt-1 max-w-sm">
                          {statusFilter === "awaiting_approval" ? t("workOrders:empty.noApprovalDesc") : t("workOrders:empty.noOrdersDesc")}
                        </p>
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
