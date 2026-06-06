import { useListWorkOrders, useCustomerApproveWorkOrder, getListWorkOrdersQueryKey } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, ChevronRight, ClipboardList, CheckCircle2, XCircle, Clock } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  under_inspection: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  awaiting_approval: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  in_repair: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800",
  ready_for_testing: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800",
  ready_for_delivery: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800/50 dark:text-zinc-400 dark:border-zinc-700/50",
  cancelled: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
};

const PRIORITY_COLORS: Record<string, string> = {
  normal: "text-zinc-500 font-medium",
  urgent: "text-amber-600 font-bold",
  vip: "text-purple-600 font-bold",
};

const STATUS_TABS = [
  { label: "All", value: "" },
  { label: "Needs Approval", value: "awaiting_approval" },
  { label: "In Repair", value: "in_repair" },
  { label: "Ready", value: "ready_for_delivery" },
  { label: "Delivered", value: "delivered" },
];

export default function WorkOrders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const approveOrder = useCustomerApproveWorkOrder();

  const params: Record<string, any> = { search, limit: 50 };
  if (statusFilter) params.status = statusFilter;

  const { data: workOrders, isLoading } = useListWorkOrders(params);

  // Count orders needing approval for badge
  const { data: pendingApprovals } = useListWorkOrders(
    { status: "awaiting_approval" as any, limit: 100 },
    { query: { queryKey: getListWorkOrdersQueryKey({ status: "awaiting_approval" as any, limit: 100 }) } }
  );
  const pendingCount = pendingApprovals?.length ?? 0;

  const handleQuickApprove = (e: React.MouseEvent, woId: number) => {
    e.stopPropagation();
    approveOrder.mutate({ id: woId, data: { approved: true, rejectionReason: "" } as any }, {
      onSuccess: () => {
        toast({ title: "Approved — repair can begin" });
        queryClient.invalidateQueries({ queryKey: getListWorkOrdersQueryKey(params) });
        queryClient.invalidateQueries({ queryKey: getListWorkOrdersQueryKey({ status: "awaiting_approval" as any, limit: 100 }) });
      },
      onError: () => toast({ title: "Approval failed", variant: "destructive" }),
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Work Orders</h1>
          <p className="text-muted-foreground mt-1 text-sm">Master queue for all vehicle services.</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          NEW INTAKE
        </Button>
      </div>

      {/* Pending Approval Banner */}
      {pendingCount > 0 && !statusFilter && !search && (
        <div
          className="bg-amber-50 border border-amber-300 rounded-lg px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-amber-100 transition-colors dark:bg-amber-900/20 dark:border-amber-700"
          onClick={() => setStatusFilter("awaiting_approval")}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            </div>
            <div>
              <p className="font-bold text-amber-800 dark:text-amber-400 text-sm">
                {pendingCount} order{pendingCount > 1 ? "s" : ""} waiting for customer approval
              </p>
              <p className="text-xs text-amber-700/70 dark:text-amber-500/70">
                Mechanic inspection is done — customer must approve the estimated cost before repairs can begin.
              </p>
            </div>
          </div>
          <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white font-bold tracking-wide shrink-0 text-xs">
            VIEW PENDING
          </Button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex gap-1.5 flex-wrap shrink-0">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3 py-1.5 rounded-md text-xs font-bold tracking-wide uppercase transition-colors ${
              statusFilter === tab.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            }`}
          >
            {tab.label}
            {tab.value === "awaiting_approval" && pendingCount > 0 && (
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                statusFilter === "awaiting_approval" ? "bg-white/20 text-white" : "bg-amber-500 text-white"
              }`}>
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Integrated Toolbar */}
      <div className="bg-card border border-border rounded-t-lg p-3 flex gap-3 items-center shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by order ID, plate, or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background h-9 text-sm focus-visible:ring-1 border-border/60 font-mono"
          />
        </div>
        {(search || statusFilter) && (
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => { setSearch(""); setStatusFilter(""); }}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Table Container */}
      <div className="flex-1 border border-t-0 border-border rounded-b-lg bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded" />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase tracking-wider font-semibold bg-muted/50 sticky top-0 z-10 backdrop-blur-sm border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-medium w-32">Order ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Vehicle</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Date</th>
                  <th className="px-4 py-3 w-36"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {workOrders?.map((wo) => {
                  const needsApproval = wo.status === "awaiting_approval";
                  return (
                    <tr
                      key={wo.id}
                      onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                      className={`hover:bg-muted/50 transition-colors cursor-pointer group ${
                        needsApproval ? "bg-amber-50/50 dark:bg-amber-900/10 hover:bg-amber-50 dark:hover:bg-amber-900/20" : ""
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-foreground group-hover:text-primary transition-colors">
                        {wo.orderNumber}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        <div className="flex flex-col">
                          <span>{wo.customer?.fullName || "—"}</span>
                          {needsApproval && (
                            <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wide">awaiting response</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded border border-border/50">
                            {wo.vehicle?.plate || "—"}
                          </span>
                          <span className="text-muted-foreground capitalize text-xs hidden md:inline-block truncate max-w-[120px]">
                            {wo.vehicle?.type} {wo.vehicle?.subModel}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] uppercase tracking-wider ${PRIORITY_COLORS[wo.priority as string] || "text-muted-foreground"}`}>
                          {wo.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-2 py-0.5 uppercase tracking-wider font-semibold border ${STATUS_COLORS[wo.status] ?? "bg-zinc-100"}`}
                        >
                          {wo.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground text-xs font-mono">
                        {new Date(wo.createdAt).toLocaleDateString("en-GB")}
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {needsApproval ? (
                          <div className="flex gap-1 justify-end">
                            <Button
                              size="sm"
                              className="h-7 px-2.5 text-[10px] font-bold tracking-wide bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm"
                              onClick={(e) => handleQuickApprove(e, wo.id)}
                              disabled={approveOrder.isPending}
                            >
                              <CheckCircle2 className="w-3 h-3 mr-1" /> APPROVE
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[10px] font-bold tracking-wide border-red-200 text-red-600 hover:bg-red-50"
                              onClick={(e) => { e.stopPropagation(); setLocation(`/admin/work-orders/${wo.id}`); }}
                            >
                              <XCircle className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors inline-block" />
                        )}
                      </td>
                    </tr>
                  );
                })}
                {workOrders?.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="flex flex-col items-center justify-center p-12 text-center">
                        <ClipboardList className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-base font-medium text-foreground">
                          {statusFilter === "awaiting_approval" ? "No orders waiting for approval" : "No work orders found"}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {statusFilter === "awaiting_approval"
                            ? "All inspections are either approved or not yet complete."
                            : "Adjust your search or create a new order."}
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
