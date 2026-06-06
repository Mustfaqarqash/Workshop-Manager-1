import { useParams, Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "@/lib/format";
import { sarToJod, jodToSar } from "@/lib/currency";
import {
  useGetWorkOrder,
  useUpdateWorkOrder,
  useUpdateWorkOrderStatus,
  useListWorkOrderParts,
  useCustomerApproveWorkOrder,
  useListInspections,
  getGetWorkOrderQueryKey,
  getListWorkOrderPartsQueryKey,
  getListInspectionsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Car,
  User,
  Wrench,
  CheckCircle2,
  Circle,
  XCircle,
  Clock,
  ArrowRight,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  FileText,
  DollarSign,
  Printer,
  ChevronRight,
  Settings2,
  ClipboardCheck,
  Package
} from "lucide-react";

const STATUS_FLOW = [
  "new", "under_inspection", "awaiting_approval", "in_repair",
  "ready_for_testing", "ready_for_delivery", "delivered"
];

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
  normal: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-border",
  urgent: "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
  vip: "bg-purple-500/10 text-purple-600 dark:text-purple-500 border-purple-500/20",
};

const NEXT_STATUS: Record<string, string> = {
  new: "under_inspection",
  under_inspection: "awaiting_approval",
  awaiting_approval: "in_repair",
  in_repair: "ready_for_testing",
  ready_for_testing: "ready_for_delivery",
  ready_for_delivery: "delivered",
};

export default function WorkOrderDetail() {
  const { t } = useTranslation(["workOrders", "common", "mechanic"]);
  const { id } = useParams();
  const workOrderId = parseInt(id || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const { data: wo, isLoading } = useGetWorkOrder(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getGetWorkOrderQueryKey(workOrderId) },
  });
  const { data: parts } = useListWorkOrderParts(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getListWorkOrderPartsQueryKey(workOrderId) },
  });
  const { data: inspections } = useListInspections(
    { workOrderId },
    { query: { enabled: !!workOrderId, queryKey: getListInspectionsQueryKey({ workOrderId }) } }
  );

  const updateStatus = useUpdateWorkOrderStatus();
  const approveOrder = useCustomerApproveWorkOrder();
  const updateCosts = useUpdateWorkOrder();
  const updatePayment = useUpdateWorkOrder();
  const [laborInput, setLaborInput] = useState("");
  const [partsInput, setPartsInput] = useState("");
  const [paymentStatusInput, setPaymentStatusInput] = useState("pending");

  useEffect(() => {
    if (wo) {
      setLaborInput(wo.laborCost ? sarToJod(Number(wo.laborCost)).toFixed(3) : "");
      setPartsInput(wo.partsCost ? sarToJod(Number(wo.partsCost)).toFixed(3) : "");
      setPaymentStatusInput(wo.paymentStatus ?? "pending");
    }
  }, [wo?.id]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetWorkOrderQueryKey(workOrderId) });
    queryClient.invalidateQueries({ queryKey: ["listWorkOrders"] });
  };

  const handleStatusAdvance = () => {
    if (!wo) return;
    const next = NEXT_STATUS[wo.status];
    if (!next) return;
    updateStatus.mutate({ id: workOrderId, data: { status: next as any } }, {
      onSuccess: () => { toast({ title: t("workOrders:detail.toast.statusAdvanced", { status: t(`common:status.${next}`) }) }); invalidate(); },
      onError: () => toast({ title: t("workOrders:detail.toast.statusFailed"), variant: "destructive" }),
    });
  };

  const handleSaveCosts = () => {
    const labor = parseFloat(laborInput) || 0;
    const parts = parseFloat(partsInput) || 0;
    updateCosts.mutate({
      id: workOrderId,
      data: {
        laborCost: jodToSar(labor),
        partsCost: jodToSar(parts),
        actualCost: jodToSar(labor + parts),
      },
    }, {
      onSuccess: () => { toast({ title: t("workOrders:detail.toast.costsSaved") }); invalidate(); },
      onError: () => toast({ title: t("workOrders:detail.toast.costsFailed"), variant: "destructive" }),
    });
  };

  const handleSavePayment = () => {
    updatePayment.mutate({
      id: workOrderId,
      data: { paymentStatus: paymentStatusInput },
    }, {
      onSuccess: () => { toast({ title: t("workOrders:detail.toast.paymentSaved") }); invalidate(); },
      onError: () => toast({ title: t("workOrders:detail.toast.paymentFailed"), variant: "destructive" }),
    });
  };

  const handleCancel = () => {
    updateStatus.mutate({ id: workOrderId, data: { status: "cancelled" as any } }, {
      onSuccess: () => { toast({ title: t("workOrders:detail.toast.cancelled") }); invalidate(); },
      onError: () => toast({ title: t("workOrders:detail.toast.cancelFailed"), variant: "destructive" }),
    });
  };

  const handleApproval = (approved: boolean) => {
    approveOrder.mutate({ id: workOrderId, data: { approved, rejectionReason: approved ? "" : rejectionReason } as any }, {
      onSuccess: () => {
        toast({ title: approved ? t("workOrders:detail.toast.approved") : t("workOrders:detail.toast.rejected") });
        setShowRejectForm(false);
        setRejectionReason("");
        invalidate();
      },
      onError: () => toast({ title: t("workOrders:detail.toast.approvalFailed"), variant: "destructive" }),
    });
  };

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-[120px] w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
           <Skeleton className="h-[200px]" />
           <Skeleton className="h-[200px]" />
        </div>
        <Skeleton className="h-[400px]" />
      </div>
    </div>
  );

  if (!wo) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <Wrench className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-lg font-medium text-foreground">{t("workOrders:detail.notFound")}</p>
      <Link href="/admin/work-orders">
        <Button variant="outline" className="mt-4 font-bold tracking-wide uppercase text-xs">{t("workOrders:detail.returnToList")}</Button>
      </Link>
    </div>
  );

  const statusIdx = STATUS_FLOW.indexOf(wo.status);
  const nextStatus = NEXT_STATUS[wo.status];
  const isCancelled = wo.status === "cancelled";
  const isDelivered = wo.status === "delivered";

  const inspection = (inspections as any[])?.[0];

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8 pb-24">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <Link href="/admin/work-orders">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground hover:text-foreground font-bold text-[10px] uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5 me-1 rtl-mirror" /> {t("workOrders:detail.back")}
            </Button>
          </Link>
          <div className="flex items-center gap-4 mt-1">
             <div className="bg-foreground text-background px-3 py-1.5 rounded border border-border shadow-sm">
                <h1 className="text-3xl font-black tracking-tight font-mono leading-none">{wo.orderNumber}</h1>
             </div>
             {(wo.priority === 'urgent' || wo.priority === 'vip') && (
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${PRIORITY_COLORS[wo.priority]}`}>
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-widest font-bold">
                    {t(`common:priority.${wo.priority}`)}
                  </span>
                </div>
             )}
          </div>
          <div className="flex gap-3 mt-4 flex-wrap items-center">
            <Badge className={`text-[10px] px-2.5 py-0.5 uppercase tracking-widest font-bold border rounded-sm ${STATUS_COLORS[wo.status]}`} variant="outline">
              {t(`common:status.${wo.status}`)}
            </Badge>
            {wo.priority === 'normal' && (
              <Badge className={`text-[10px] px-2.5 py-0.5 uppercase tracking-widest font-bold border rounded-sm ${PRIORITY_COLORS[wo.priority as string]}`} variant="outline">
                {t("workOrders:detail.priorityBadge", { priority: t(`common:priority.${wo.priority}`) })}
              </Badge>
            )}
            {wo.paymentStatus && (
              <Badge variant="outline" className={`text-[10px] px-2.5 py-0.5 uppercase tracking-widest font-bold border rounded-sm ${wo.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-zinc-100 text-zinc-600 border-zinc-200"}`}>
                {t("workOrders:detail.paymentBadge", { status: t(`workOrders:paymentStatus.${wo.paymentStatus}`, { defaultValue: wo.paymentStatus }) })}
              </Badge>
            )}
            <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest font-bold ms-1 border-s border-border/50 ps-3">
               {formatDateTime(wo.createdAt as string)}
            </span>
          </div>
        </div>
        
        {/* Action Panel */}
        <div className="flex flex-wrap gap-2 shrink-0">
          {!isCancelled && !isDelivered && (
            <Button onClick={handleCancel} variant="ghost" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-bold text-xs tracking-wider uppercase">
              {t("workOrders:detail.cancel")}
            </Button>
          )}
          <Link href={`/admin/work-orders/${workOrderId}/invoice`}>
            <Button variant="outline" className="font-bold text-xs tracking-wider uppercase border-border/60 shadow-sm bg-card">
              <Printer className="w-3.5 h-3.5 me-2" /> {t("workOrders:detail.invoice")}
            </Button>
          </Link>
          {nextStatus && !isCancelled && !isDelivered && wo.status !== "awaiting_approval" && (
            <Button onClick={handleStatusAdvance} disabled={updateStatus.isPending} className="font-bold text-xs tracking-wider uppercase shadow-md active:scale-[0.98] transition-transform">
              {t(`workOrders:detail.nextStatus.${wo.status}`)} <ArrowRight className="w-4 h-4 ms-2 rtl-mirror" />
            </Button>
          )}
        </div>
      </div>

      {/* Stepper Timeline */}
      <div className="bg-card border border-border/60 rounded-lg p-6 shadow-sm overflow-x-auto animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
        <div className="flex items-center gap-0 min-w-[750px]">
          {STATUS_FLOW.map((s, i) => {
            const done = isCancelled ? false : statusIdx > i;
            const active = !isCancelled && statusIdx === i;
            return (
              <div key={s} className="flex items-center flex-1">
                <div className="flex flex-col items-center min-w-[90px] relative group">
                  <div className={`w-8 h-8 rounded bg-background flex items-center justify-center z-10 border-2 transition-colors duration-300 ${
                    done ? "border-primary text-primary shadow-[0_0_10px_rgba(249,115,22,0.2)]" :
                    active ? "border-primary text-primary ring-4 ring-primary/10 shadow-sm" :
                    "border-border/60 text-muted-foreground/40"
                  }`}>
                    {done ? <CheckCircle2 className="w-4 h-4" /> :
                     active ? <div className="w-2.5 h-2.5 rounded-sm bg-primary animate-pulse" /> :
                     <Circle className="w-2 h-2 fill-current" />}
                  </div>
                  <span className={`text-[9px] uppercase tracking-widest font-bold mt-3 text-center leading-tight w-24 transition-colors ${
                     active ? "text-primary" : 
                     done ? "text-foreground" : 
                     "text-muted-foreground/40"
                  }`}>
                    {t(`common:status.${s}`)}
                  </span>
                </div>
                {i < STATUS_FLOW.length - 1 && (
                  <div className="h-[2px] flex-1 mx-2 bg-border/40 relative overflow-hidden rounded-full">
                     <div className={`absolute inset-0 bg-primary transition-all duration-700 ease-in-out origin-left ${done ? "scale-x-100" : "scale-x-0"}`}></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {isCancelled && (
           <div className="mt-8 flex items-center justify-center gap-2 text-destructive bg-destructive/5 border border-destructive/20 p-3 rounded text-xs font-bold uppercase tracking-widest animate-in zoom-in-95 duration-300">
              <XCircle className="w-4 h-4" /> {t("workOrders:detail.orderCancelled")}
           </div>
        )}
      </div>

      {/* Customer Approval Block — full-width, unmissable */}
      {wo.status === "awaiting_approval" && (
        <div className="border border-amber-500/30 rounded-lg overflow-hidden shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both">
          <div className="bg-amber-500/10 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-amber-500/20">
            <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-500 shrink-0">
                  <Clock className="w-4 h-4" />
               </div>
               <div className="flex flex-col">
                 <span className="font-black text-amber-700 dark:text-amber-500 uppercase tracking-widest text-sm">
                   {t("workOrders:detail.approval.title")}
                 </span>
                 <span className="text-xs text-amber-600/80 dark:text-amber-500/80 font-medium">
                   {t("workOrders:detail.approval.explanation")}
                 </span>
               </div>
            </div>
            <Badge className="bg-amber-500 text-white hover:bg-amber-600 border-0 font-bold uppercase tracking-widest text-[10px] px-3 py-1 shadow-sm">
              {t("workOrders:detail.approval.actionRequired")}
            </Badge>
          </div>

          <div className="bg-card p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-background rounded-md border border-border/60 p-5 flex flex-col justify-center">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-2">{t("workOrders:detail.approval.estimatedTotal")}</p>
                  <p className="font-mono font-black text-3xl text-foreground mb-2">
                    {wo.estimatedCost ? `${t("common:currency")} ${sarToJod(Number(wo.estimatedCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : <span className="text-muted-foreground text-lg">{t("workOrders:detail.approval.notSet")}</span>}
                  </p>
                  {wo.laborCost && (
                    <div className="flex items-center gap-4 text-xs font-mono font-medium text-muted-foreground pt-3 border-t border-border/50">
                      <span>{t("common:labels.labor")}: {sarToJod(Number(wo.laborCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                      <span>{t("common:labels.parts")}: {sarToJod(Number(wo.partsCost ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                    </div>
                  )}
              </div>

              <div className="bg-background rounded-md border border-border/60 p-5 flex flex-col">
                <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-3">{t("workOrders:detail.approval.services")}</p>
                {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 ? (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {(wo.serviceTypes as string[]).map(s => (
                      <Badge key={s} variant="secondary" className="text-[10px] uppercase font-bold tracking-widest rounded-sm bg-muted text-foreground">
                        {t(`workOrders:serviceTypes.${s}`, { defaultValue: s.replace(/_/g, " ") })}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground mb-4">{t("workOrders:detail.approval.noServices")}</span>
                )}
                {inspection?.diagnosisNotes && (
                  <div className="mt-auto bg-muted/50 p-3 rounded-sm border border-border/50">
                     <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.approval.diagnosis")}</p>
                     <p className="text-xs font-medium text-foreground leading-relaxed">
                       {inspection.diagnosisNotes}
                     </p>
                  </div>
                )}
              </div>
            </div>

            {/* Approve / Reject actions */}
            {!showRejectForm ? (
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 text-white font-bold tracking-widest uppercase text-xs h-10 px-8 shadow-sm transition-transform active:scale-[0.98]"
                  onClick={() => handleApproval(true)}
                  disabled={approveOrder.isPending}
                >
                  <ThumbsUp className="w-3.5 h-3.5 me-2" />
                  {t("workOrders:detail.approval.approveButton")}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 sm:flex-none font-bold tracking-widest uppercase text-xs h-10 px-6 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-500 dark:hover:bg-red-900/20"
                  onClick={() => setShowRejectForm(true)}
                  disabled={approveOrder.isPending}
                >
                  <ThumbsDown className="w-3.5 h-3.5 me-2" />
                  {t("workOrders:detail.approval.rejectButton")}
                </Button>
              </div>
            ) : (
              <div className="bg-red-50/50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 rounded-md p-5 space-y-4 animate-in fade-in zoom-in-95 duration-300">
                <p className="text-xs font-bold uppercase tracking-widest text-red-700 dark:text-red-400">
                  {t("workOrders:detail.approval.rejectPrompt")}
                </p>
                <Textarea
                  placeholder={t("workOrders:detail.approval.rejectPlaceholder")}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="bg-background border-border/80 text-sm resize-none font-medium"
                  rows={3}
                />
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="destructive"
                    className="font-bold tracking-widest uppercase text-[10px] h-9 px-6"
                    onClick={() => handleApproval(false)}
                    disabled={approveOrder.isPending}
                  >
                    <XCircle className="w-3.5 h-3.5 me-1.5" />
                    {t("workOrders:detail.approval.confirmRejection")}
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase h-9"
                    onClick={() => { setShowRejectForm(false); setRejectionReason(""); }}
                  >
                    {t("workOrders:detail.approval.back")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
         <div className="lg:col-span-2 space-y-6">
            
            {/* Mechanics & Services */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
               <Card className="shadow-sm border-border/60 bg-card hover:border-border transition-colors">
                 <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                   <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                     <User className="w-3.5 h-3.5 text-primary" /> {t("workOrders:detail.operator.title")}
                   </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-5 space-y-4">
                   <div className="flex flex-col">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.operator.clientName")}</span>
                      <Link href={`/admin/customers/${(wo as any).customer?.id}`}>
                         <span className="font-extrabold text-base hover:text-primary transition-colors cursor-pointer block">
                            {(wo as any).customer?.fullName ?? "—"}
                         </span>
                      </Link>
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.operator.contact")}</span>
                      <span className="font-mono text-sm font-medium">{(wo as any).customer?.phone ?? "—"}</span>
                   </div>
                   
                   <div className="border-t border-border/50 pt-4 mt-4">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-2 block">{t("workOrders:detail.operator.assignedTechs")}</span>
                      {(wo.mechanics && wo.mechanics.length > 0) ? (
                         <div className="flex flex-wrap gap-1.5">
                            {wo.mechanics.map(m => (
                               <Badge key={m.id} variant="secondary" className="text-[10px] uppercase font-bold tracking-widest rounded-sm bg-muted text-foreground border border-border/50">
                                  {m.fullName}
                               </Badge>
                            ))}
                         </div>
                      ) : (
                         <span className="text-xs font-mono text-muted-foreground">—</span>
                      )}
                   </div>
                 </CardContent>
               </Card>

               <Card className="shadow-sm border-border/60 bg-card hover:border-border transition-colors">
                 <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                   <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                     <Car className="w-3.5 h-3.5 text-primary" /> {t("workOrders:detail.vehicle.title")}
                   </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-5 space-y-4">
                   <div className="flex justify-between items-start">
                      <div className="flex flex-col">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.vehicle.model")}</span>
                         <span className="font-extrabold text-base capitalize">
                            {(wo as any).vehicle?.type ?? "—"} {(wo as any).vehicle?.subModel}
                         </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border/50">{(wo as any).vehicle?.year}</span>
                   </div>
                   
                   <div className="flex flex-col pt-1">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.vehicle.registration")}</span>
                      <div className="inline-flex bg-background border border-border/80 px-3 py-1.5 rounded-sm shadow-[0_1px_2px_rgba(0,0,0,0.05)] w-fit items-center justify-center">
                         <span className="font-mono font-black text-sm tracking-widest text-foreground">{(wo as any).vehicle?.plate ?? "—"}</span>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-4 mt-4">
                      <div className="flex flex-col">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.vehicle.mileage")}</span>
                         <span className="font-mono text-xs font-medium">{(wo as any).vehicle?.currentMileage?.toLocaleString() ?? "—"} {t("common:units.km")}</span>
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("workOrders:detail.vehicle.vin")}</span>
                         <span className="font-mono text-[10px] font-medium text-muted-foreground">{(wo as any).vehicle?.vin || "—"}</span>
                      </div>
                   </div>
                 </CardContent>
               </Card>
            </div>

            {/* Checklist / Notes */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-primary" /> {t("workOrders:detail.details")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-6">
                
                {/* Reception Notes */}
                <div className="space-y-4">
                   <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                         <FileText className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex flex-col flex-1">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("workOrders:detail.customerComplaint")}</span>
                         {wo.customerComplaint ? (
                            <p className="text-sm font-medium leading-relaxed text-foreground bg-background border border-border/60 p-3 rounded-md">{wo.customerComplaint}</p>
                         ) : (
                            <span className="text-xs font-mono text-muted-foreground">—</span>
                         )}
                      </div>
                   </div>
                   <div className="flex items-start gap-4 ms-12">
                      <div className="flex flex-col flex-1 border-t border-border/50 pt-3 mt-1">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("workOrders:detail.receptionNotes")}</span>
                         {wo.receptionNotes ? (
                            <p className="text-sm text-muted-foreground leading-relaxed italic">{wo.receptionNotes}</p>
                         ) : (
                            <span className="text-xs font-mono text-muted-foreground">—</span>
                         )}
                      </div>
                   </div>
                </div>

                {/* Mechanic Inspection Notes */}
                {inspection && (
                   <div className="border-t border-border/50 pt-5 space-y-4">
                      <div className="flex items-start gap-4">
                         <div className="w-8 h-8 rounded bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                            <Settings2 className="w-4 h-4 text-primary" />
                         </div>
                         <div className="flex flex-col flex-1">
                            <span className="text-[9px] uppercase tracking-widest font-bold text-primary mb-1.5">{t("workOrders:detail.mechanicDiagnosis")}</span>
                            {inspection.diagnosisNotes ? (
                               <p className="text-sm font-medium leading-relaxed text-foreground bg-primary/5 border border-primary/10 p-3 rounded-md">{inspection.diagnosisNotes}</p>
                            ) : (
                               <span className="text-xs font-mono text-muted-foreground">—</span>
                            )}
                         </div>
                      </div>
                   </div>
                )}
              </CardContent>
            </Card>
         </div>

         {/* Right Sidebar: Parts & Financials */}
         <div className="space-y-6">
            
            {/* Parts Usage */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 text-primary" /> {t("workOrders:detail.partsUsed")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {parts && (parts as any[]).length > 0 ? (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-4 py-2 font-semibold">{t("workOrders:detail.partName")}</th>
                           <th className="px-4 py-2 font-semibold text-center">{t("workOrders:detail.qty")}</th>
                           <th className="px-4 py-2 font-semibold text-end">{t("workOrders:detail.price")}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(parts as any[]).map(p => (
                          <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                             <td className="px-4 py-3">
                                <div className="flex flex-col">
                                   <span className="font-semibold text-xs text-foreground">{p.part?.name}</span>
                                   <span className="text-[10px] font-mono text-muted-foreground">{p.part?.partNumber}</span>
                                </div>
                             </td>
                             <td className="px-4 py-3 text-center font-mono text-xs font-bold">{p.quantity}</td>
                             <td className="px-4 py-3 text-end font-mono text-xs font-medium">
                                {sarToJod(Number(p.unitPrice)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center flex flex-col items-center">
                     <Package className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t("workOrders:detail.noParts")}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Financials Summary */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5 text-primary" /> {t("workOrders:detail.financials")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                {/* Estimated cost — always read-only */}
                <div className="flex justify-between items-center py-1">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("workOrders:detail.estimated")}</span>
                  <span className="font-mono font-bold text-sm">
                    {wo.estimatedCost ? `${t("common:currency")} ${sarToJod(Number(wo.estimatedCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "—"}
                  </span>
                </div>

                {wo.status === "ready_for_testing" ? (
                  /* ── Editable cost entry (ready_for_testing only) ── */
                  <>
                    <div className="rounded-md bg-teal-500/8 border border-teal-500/20 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-teal-700 dark:text-teal-400">
                        {t("workOrders:detail.costEntry.hint")}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground flex items-center gap-1.5">
                        {t("common:labels.labor")}
                        <span className="text-[9px] normal-case font-normal text-muted-foreground/60">({t("common:currency")})</span>
                      </label>
                      <Input
                        type="number"
                        min="0"
                        step="0.001"
                        value={laborInput}
                        onChange={(e) => setLaborInput(e.target.value)}
                        placeholder="0.000"
                        className="font-mono text-sm h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground flex items-center gap-1.5">
                        {t("common:labels.parts")}
                        <span className="text-[9px] normal-case font-normal text-muted-foreground/60">({t("common:currency")})</span>
                      </label>
                      <Input
                        type="number"
                        min="0"
                        step="0.001"
                        value={partsInput}
                        onChange={(e) => setPartsInput(e.target.value)}
                        placeholder="0.000"
                        className="font-mono text-sm h-9"
                      />
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-border/50">
                      <span className="text-[10px] uppercase tracking-widest font-black text-foreground">{t("workOrders:detail.actualTotal")}</span>
                      <span className="font-mono font-black text-lg text-primary">
                        {((parseFloat(laborInput) || 0) + (parseFloat(partsInput) || 0)) > 0
                          ? `${t("common:currency")} ${((parseFloat(laborInput) || 0) + (parseFloat(partsInput) || 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
                          : "—"}
                      </span>
                    </div>

                    <Button
                      className="w-full h-9 text-[10px] font-black uppercase tracking-widest mt-1"
                      onClick={handleSaveCosts}
                      disabled={updateCosts.isPending}
                    >
                      {updateCosts.isPending ? t("common:actions.saving") : t("workOrders:detail.costEntry.save")}
                    </Button>
                  </>
                ) : (
                  /* ── Read-only display for all other stages ── */
                  <>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("common:labels.labor")}</span>
                      <span className="font-mono font-medium text-sm text-muted-foreground">
                        {wo.laborCost ? `${t("common:currency")} ${sarToJod(Number(wo.laborCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-border/50 pb-4">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("common:labels.parts")}</span>
                      <span className="font-mono font-medium text-sm text-muted-foreground">
                        {wo.partsCost ? `${t("common:currency")} ${sarToJod(Number(wo.partsCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[10px] uppercase tracking-widest font-black text-foreground">{t("workOrders:detail.actualTotal")}</span>
                      <span className="font-mono font-black text-lg text-primary">
                        {wo.actualCost ? `${t("common:currency")} ${sarToJod(Number(wo.actualCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "—"}
                      </span>
                    </div>
                  </>
                )}

                {wo.status === "ready_for_delivery" ? (
                  /* ── Editable payment status (ready_for_delivery only) ── */
                  <div className="mt-4 space-y-3 pt-4 border-t border-border/50">
                    <div className="rounded-md bg-emerald-500/8 border border-emerald-500/20 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-emerald-700 dark:text-emerald-400">
                        {t("workOrders:detail.paymentEntry.hint")}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                        {t("workOrders:detail.paymentStatusLabel")}
                      </label>
                      <Select value={paymentStatusInput} onValueChange={setPaymentStatusInput}>
                        <SelectTrigger className="h-9 text-xs font-bold uppercase tracking-widest">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(["paid", "partial", "unpaid", "pending"] as const).map((s) => (
                            <SelectItem key={s} value={s} className="text-xs font-bold uppercase tracking-widest">
                              {t(`workOrders:paymentStatus.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      className="w-full h-9 text-[10px] font-black uppercase tracking-widest"
                      onClick={handleSavePayment}
                      disabled={updatePayment.isPending}
                    >
                      {updatePayment.isPending ? t("common:actions.saving") : t("workOrders:detail.paymentEntry.save")}
                    </Button>
                  </div>
                ) : (
                  wo.paymentStatus && (
                    <div className={`mt-4 p-3 rounded-md border flex items-center justify-between ${
                      wo.paymentStatus === 'paid' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-500' :
                      wo.paymentStatus === 'partial' ? 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-500' :
                      'bg-muted border-border/60 text-muted-foreground'
                    }`}>
                      <span className="text-[9px] uppercase tracking-widest font-bold">{t("workOrders:detail.paymentStatusLabel")}</span>
                      <span className="text-xs uppercase tracking-widest font-bold">{t(`workOrders:paymentStatus.${wo.paymentStatus}`)}</span>
                    </div>
                  )
                )}
              </CardContent>
            </Card>

         </div>
      </div>
    </div>
  );
}