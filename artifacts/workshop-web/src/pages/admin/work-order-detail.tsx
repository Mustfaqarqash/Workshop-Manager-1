import { useParams, Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "@/lib/format";
import { sarToJod } from "@/lib/currency";
import {
  useGetWorkOrder,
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
  Package,
  ArrowRight,
  ClipboardCheck,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  FileText,
  DollarSign,
  Printer,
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
  normal: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  urgent: "bg-amber-500 text-white dark:bg-amber-600 border-none",
  vip: "bg-purple-600 text-white dark:bg-purple-600 border-none",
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
      <div className="grid grid-cols-2 gap-6">
        <Skeleton className="h-[200px]" />
        <Skeleton className="h-[200px]" />
      </div>
    </div>
  );

  if (!wo) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <Wrench className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-lg font-medium text-foreground">{t("workOrders:detail.notFound")}</p>
      <Link href="/admin/work-orders">
        <Button variant="outline" className="mt-4 font-bold tracking-wide">{t("workOrders:detail.returnToList")}</Button>
      </Link>
    </div>
  );

  const statusIdx = STATUS_FLOW.indexOf(wo.status);
  const nextStatus = NEXT_STATUS[wo.status];
  const isCancelled = wo.status === "cancelled";
  const isDelivered = wo.status === "delivered";

  const inspection = (inspections as any[])?.[0];

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6 pb-24">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link href="/admin/work-orders">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground font-semibold text-xs tracking-wider">
              <ArrowLeft className="w-4 h-4 me-1 rtl-mirror" /> {t("workOrders:detail.back")}
            </Button>
          </Link>
          <div className="flex items-center gap-3">
             <h1 className="text-4xl font-extrabold tracking-tight font-mono">{wo.orderNumber}</h1>
             {(wo.priority === 'urgent' || wo.priority === 'vip') && (
                <AlertTriangle className={`w-6 h-6 ${wo.priority === 'vip' ? 'text-purple-500' : 'text-amber-500'}`} />
             )}
          </div>
          <div className="flex gap-2 mt-3 flex-wrap items-center">
            <Badge className={`text-xs px-2.5 py-0.5 uppercase tracking-wider font-bold border ${STATUS_COLORS[wo.status]}`} variant="outline">
              {t(`common:status.${wo.status}`)}
            </Badge>
            <Badge className={`text-xs px-2.5 py-0.5 uppercase tracking-wider font-bold border-transparent ${PRIORITY_COLORS[wo.priority as string]}`} variant="outline">
              {t("workOrders:detail.priorityBadge", { priority: t(`common:priority.${wo.priority}`) })}
            </Badge>
            {wo.paymentStatus && (
              <Badge variant="outline" className={`text-[10px] px-2 uppercase tracking-wider font-bold border ${wo.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-zinc-100 text-zinc-600 border-zinc-200"}`}>
                {t("workOrders:detail.paymentBadge", { status: t(`workOrders:paymentStatus.${wo.paymentStatus}`, { defaultValue: wo.paymentStatus }) })}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground font-mono ms-2 border-s border-border ps-2">
               {formatDateTime(wo.createdAt as string)}
            </span>
          </div>
        </div>
        
        {/* Action Panel */}
        <div className="flex flex-wrap gap-2 shrink-0 bg-card p-2 rounded-lg border border-border/60 shadow-sm">
          {!isCancelled && !isDelivered && (
            <Button onClick={handleCancel} variant="ghost" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-bold text-xs tracking-wider">
              {t("workOrders:detail.cancel")}
            </Button>
          )}
          <Link href={`/admin/work-orders/${workOrderId}/invoice`}>
            <Button variant="outline" className="font-bold text-xs tracking-wider border-border/60">
              <Printer className="w-3.5 h-3.5 me-1.5" /> {t("workOrders:detail.invoice")}
            </Button>
          </Link>
          {nextStatus && !isCancelled && !isDelivered && wo.status !== "awaiting_approval" && (
            <Button onClick={handleStatusAdvance} disabled={updateStatus.isPending} className="font-bold text-xs tracking-wider shadow-sm">
              {t(`workOrders:detail.nextStatus.${wo.status}`)} <ArrowRight className="w-3.5 h-3.5 ms-1.5 rtl-mirror" />
            </Button>
          )}
        </div>
      </div>

      {/* Stepper Timeline */}
      <div className="bg-card border border-border/60 rounded-xl p-6 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-0 min-w-[700px]">
          {STATUS_FLOW.map((s, i) => {
            const done = isCancelled ? false : statusIdx > i;
            const active = !isCancelled && statusIdx === i;
            const future = !done && !active;
            return (
              <div key={s} className="flex items-center flex-1">
                <div className="flex flex-col items-center min-w-[80px] relative">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center z-10 border-2 transition-all ${
                    done ? "bg-primary border-primary text-primary-foreground shadow-sm" :
                    active ? "bg-background border-primary text-primary ring-4 ring-primary/20" :
                    "bg-muted border-muted text-muted-foreground/50"
                  }`}>
                    {done ? <CheckCircle2 className="w-4 h-4" /> :
                     active ? <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" /> :
                     <Circle className="w-2.5 h-2.5 fill-current" />}
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider font-bold mt-2 text-center leading-tight absolute top-8 pt-1 w-24 ${
                     active ? "text-primary" : 
                     done ? "text-foreground" : 
                     "text-muted-foreground/50"
                  }`}>
                    {t(`common:status.${s}`)}
                  </span>
                </div>
                {i < STATUS_FLOW.length - 1 && (
                  <div className={`h-1 flex-1 mx-2 rounded-full transition-colors ${done ? "bg-primary" : "bg-muted"}`} />
                )}
              </div>
            );
          })}
        </div>
        {isCancelled && (
           <div className="mt-8 flex items-center justify-center gap-2 text-destructive bg-destructive/10 p-2 rounded-md font-bold uppercase tracking-wider text-sm">
              <XCircle className="w-5 h-5" /> {t("workOrders:detail.orderCancelled")}
           </div>
        )}
      </div>

      {/* Customer Approval Block — full-width, unmissable */}
      {wo.status === "awaiting_approval" && (
        <div className="border-2 border-amber-400 dark:border-amber-600 rounded-xl overflow-hidden shadow-lg">
          {/* Header stripe */}
          <div className="bg-amber-400 dark:bg-amber-600 px-6 py-3 flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-900 dark:text-white shrink-0" />
            <div className="flex-1">
              <span className="font-extrabold text-amber-900 dark:text-white uppercase tracking-widest text-sm">
                {t("workOrders:detail.approval.title")}
              </span>
            </div>
            <Badge className="bg-amber-900/20 text-amber-900 dark:bg-white/20 dark:text-white border-0 font-bold uppercase tracking-wide text-[10px]">
              {t("workOrders:detail.approval.actionRequired")}
            </Badge>
          </div>

          <div className="bg-amber-50/70 dark:bg-amber-900/10 p-6 space-y-5">
            {/* Explanation */}
            <div className="flex gap-3 items-start">
              <FileText className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                {t("workOrders:detail.approval.explanation")}
              </p>
            </div>

            {/* Cost + services summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-zinc-900 rounded-lg border border-amber-200 dark:border-amber-800 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">{t("workOrders:detail.approval.estimatedTotal")}</p>
                  <p className="font-mono font-extrabold text-2xl text-amber-700 dark:text-amber-400">
                    {wo.estimatedCost ? `${t("common:currency")} ${sarToJod(Number(wo.estimatedCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : <span className="text-muted-foreground text-lg">{t("workOrders:detail.approval.notSet")}</span>}
                  </p>
                  {wo.laborCost && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("workOrders:detail.approval.breakdown", { currency: t("common:currency"), labor: sarToJod(Number(wo.laborCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }), parts: sarToJod(Number(wo.partsCost ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) })}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-zinc-900 rounded-lg border border-amber-200 dark:border-amber-800 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-2">{t("workOrders:detail.approval.services")}</p>
                {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {(wo.serviceTypes as string[]).map(s => (
                      <Badge key={s} variant="outline" className="text-[10px] uppercase font-bold tracking-wide bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-300">
                        {t(`workOrders:serviceTypes.${s}`, { defaultValue: s.replace(/_/g, " ") })}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">{t("workOrders:detail.approval.noServices")}</span>
                )}
                {inspection?.diagnosisNotes && (
                  <p className="text-xs text-muted-foreground mt-2 italic border-t border-amber-100 dark:border-amber-800 pt-2">
                    "{inspection.diagnosisNotes}"
                  </p>
                )}
              </div>
            </div>

            {/* Approve / Reject actions */}
            {!showRejectForm ? (
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-600 text-white font-bold tracking-wide shadow-md text-sm h-11 px-8"
                  onClick={() => handleApproval(true)}
                  disabled={approveOrder.isPending}
                >
                  <ThumbsUp className="w-4 h-4 me-2" />
                  {t("workOrders:detail.approval.approveButton")}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 sm:flex-none font-bold tracking-wide border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20 h-11 px-6 text-sm"
                  onClick={() => setShowRejectForm(true)}
                  disabled={approveOrder.isPending}
                >
                  <ThumbsDown className="w-4 h-4 me-2" />
                  {t("workOrders:detail.approval.rejectButton")}
                </Button>
              </div>
            ) : (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 space-y-3">
                <p className="text-sm font-bold text-red-700 dark:text-red-400">
                  {t("workOrders:detail.approval.rejectPrompt")}
                </p>
                <Textarea
                  placeholder={t("workOrders:detail.approval.rejectPlaceholder")}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="bg-white dark:bg-zinc-900 border-red-200 dark:border-red-700 text-sm resize-none"
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button
                    className="bg-red-600 hover:bg-red-700 text-white font-bold tracking-wide text-xs"
                    onClick={() => handleApproval(false)}
                    disabled={approveOrder.isPending}
                  >
                    <XCircle className="w-3.5 h-3.5 me-1.5" />
                    {t("workOrders:detail.approval.confirmRejection")}
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-muted-foreground text-xs font-semibold"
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         <div className="lg:col-span-2 space-y-6">
            
            {/* Mechanics & Services */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <Card className="shadow-sm border-border/60">
                 <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                   <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                     <User className="w-4 h-4 text-primary" /> {t("workOrders:detail.operator.title")}
                   </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-4 space-y-3">
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("workOrders:detail.operator.clientName")}</span>
                      <Link href={`/admin/customers/${(wo as any).customer?.id}`}>
                         <span className="font-bold text-base hover:text-primary transition-colors cursor-pointer">
                            {(wo as any).customer?.fullName ?? "—"}
                         </span>
                      </Link>
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("workOrders:detail.operator.contact")}</span>
                      <span className="font-mono text-sm">{(wo as any).customer?.phone ?? "—"}</span>
                   </div>
                   
                   <div className="border-t border-border/50 pt-3 mt-3">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1 block">{t("workOrders:detail.operator.assignedTechs")}</span>
                      {(wo.mechanics && wo.mechanics.length > 0) ? (
                         <div className="flex flex-wrap gap-1">
                            {wo.mechanics.map(m => (
                               <Badge key={m.id} variant="secondary" className="text-[10px] uppercase font-bold tracking-wider rounded-sm">
                                  {m.fullName}
                               </Badge>
                            ))}
                         </div>
                      ) : (
                         <span className="text-sm font-medium text-muted-foreground">—</span>
                      )}
                   </div>
                 </CardContent>
               </Card>

               <Card className="shadow-sm border-border/60">
                 <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                   <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                     <Car className="w-4 h-4 text-primary" /> {t("workOrders:detail.vehicle.title")}
                   </CardTitle>
                 </CardHeader>
                 <CardContent className="pt-4 space-y-3">
                   <div className="flex justify-between items-end">
                      <div className="flex flex-col">
                         <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("workOrders:detail.vehicle.model")}</span>
                         <span className="font-bold text-base capitalize">
                            {(wo as any).vehicle?.type ?? "—"} {(wo as any).vehicle?.subModel}
                         </span>
                      </div>
                      <span className="font-mono text-sm font-bold">{(wo as any).vehicle?.year}</span>
                   </div>
                   
                   <div className="flex flex-col pt-1">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">{t("workOrders:detail.vehicle.registration")}</span>
                      <div className="inline-flex bg-background border border-border px-3 py-1 rounded shadow-sm w-fit items-center justify-center">
                         <span className="font-mono font-bold text-base tracking-widest">{(wo as any).vehicle?.plate ?? "—"}</span>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-3 mt-3">
                      <div className="flex flex-col">
                         <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("workOrders:detail.vehicle.mileage")}</span>
                         <span className="font-mono text-xs font-medium">{(wo as any).vehicle?.currentMileage?.toLocaleString() ?? "—"} {t("common:units.km")}</span>
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("workOrders:detail.vehicle.vin")}</span>
                         <span className="font-mono text-[10px] font-medium text-muted-foreground">{(wo as any).vehicle?.vin || "—"}</span>
                      </div>
                   </div>
                 </CardContent>
               </Card>
            </div>

            {/* Notes & Diagnostics */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-primary" /> {t("workOrders:detail.diagnostics.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-6">
                
                {/* Service tags */}
                {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">{t("workOrders:detail.diagnostics.requestedServices")}</span>
                      <div className="flex flex-wrap gap-1.5">
                         {(wo.serviceTypes as string[]).map(s => (
                           <Badge key={s} variant="outline" className="uppercase font-bold tracking-wider text-[10px] bg-background">
                             {t(`workOrders:serviceTypes.${s}`, { defaultValue: s.replace(/_/g, " ") })}
                           </Badge>
                         ))}
                      </div>
                   </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">{t("workOrders:detail.diagnostics.clientComplaint")}</span>
                      <div className="bg-muted/30 p-3 rounded-md border border-border/50 text-sm leading-relaxed min-h-[80px]">
                         {wo.customerComplaint || <span className="text-muted-foreground italic">{t("workOrders:detail.diagnostics.noneRecorded")}</span>}
                      </div>
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">{t("workOrders:detail.diagnostics.receptionNotes")}</span>
                      <div className="bg-muted/30 p-3 rounded-md border border-border/50 text-sm leading-relaxed min-h-[80px]">
                         {wo.receptionNotes || <span className="text-muted-foreground italic">{t("workOrders:detail.diagnostics.noneRecorded")}</span>}
                      </div>
                   </div>
                </div>

                {/* Mechanic Inspection Data */}
                {inspection && (
                   <div className="border-t border-border/50 pt-5 mt-2 space-y-4">
                      <span className="text-xs uppercase tracking-wider font-bold text-foreground">{t("workOrders:detail.diagnostics.technicianReport")}</span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {inspection.diagnosisNotes && (
                           <div>
                             <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">{t("workOrders:detail.diagnostics.diagnosis")}</p>
                             <p className="text-sm bg-background p-2 rounded border border-border/30">{inspection.diagnosisNotes}</p>
                           </div>
                         )}
                         {inspection.repairNotes && (
                           <div>
                             <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">{t("workOrders:detail.diagnostics.repairExecution")}</p>
                             <p className="text-sm bg-background p-2 rounded border border-border/30">{inspection.repairNotes}</p>
                           </div>
                         )}
                      </div>
                      
                      {inspection.checklist && Object.keys(inspection.checklist).length > 0 && (
                        <div>
                          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">{t("workOrders:detail.diagnostics.checklistStatus")}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(inspection.checklist as Record<string, string>).map(([item, status]) => (
                              <div
                                key={item}
                                className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                  status === "ok" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                  status === "attention" ? "bg-amber-50 text-amber-700 border-amber-200" :
                                  "bg-red-50 text-red-700 border-red-200"
                                }`}
                              >
                                {t(`mechanic:checklist.${item}`, { defaultValue: item.replace(/_/g, " ") })}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                   </div>
                )}
              </CardContent>
            </Card>

            {/* Parts Table */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" /> {t("workOrders:detail.parts.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                 {parts && (parts as any[]).length > 0 ? (
                    <table className="w-full text-sm text-start">
                       <thead className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground bg-background border-b border-border/50">
                          <tr>
                             <th className="px-4 py-2 w-16 text-center">{t("workOrders:detail.parts.qty")}</th>
                             <th className="px-4 py-2 border-s border-border/30">{t("workOrders:detail.parts.component")}</th>
                             <th className="px-4 py-2 text-end">{t("workOrders:detail.parts.unitPrice")}</th>
                             <th className="px-4 py-2 text-end">{t("workOrders:detail.parts.lineTotal")}</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-border/30 font-mono">
                          {(parts as any[]).map((p: any) => (
                             <tr key={p.id} className="hover:bg-muted/20">
                                <td className="px-4 py-2 text-center font-bold">{p.quantity}</td>
                                <td className="px-4 py-2 border-s border-border/30">
                                   <div className="flex flex-col font-sans">
                                      <span className="font-semibold text-xs">{p.part?.name ?? "—"}</span>
                                      <span className="text-[10px] text-muted-foreground font-mono">{p.part?.partNumber}</span>
                                   </div>
                                </td>
                                <td className="px-4 py-2 text-end text-xs">{t("common:currency")} {sarToJod(Number(p.unitPrice)).toFixed(3)}</td>
                                <td className="px-4 py-2 text-end font-bold text-xs">{t("common:currency")} {sarToJod(p.quantity * Number(p.unitPrice)).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3})}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 ) : (
                    <div className="p-6 text-center">
                       <span className="text-sm font-medium text-muted-foreground">{t("workOrders:detail.parts.empty")}</span>
                    </div>
                 )}
              </CardContent>
            </Card>

         </div>

         {/* Sidebar: Financials */}
         <div className="space-y-6">
            <Card className="shadow-sm border-border/60 sticky top-20">
              <CardHeader className="bg-primary/5 pb-3 border-b border-primary/10">
                <CardTitle className="text-xs uppercase tracking-wider text-primary font-bold flex items-center gap-2">
                  {t("workOrders:detail.financial.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-3 font-mono text-sm">
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground font-sans text-xs uppercase font-semibold tracking-wider">{t("workOrders:detail.financial.laborCost")}</span>
                    <span className="font-medium">{wo.laborCost ? `${t("common:currency")} ${sarToJod(Number(wo.laborCost)).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3})}` : "—"}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground font-sans text-xs uppercase font-semibold tracking-wider">{t("workOrders:detail.financial.partsCost")}</span>
                    <span className="font-medium">{wo.partsCost ? `${t("common:currency")} ${sarToJod(Number(wo.partsCost)).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3})}` : "—"}</span>
                  </div>
                  
                  <div className="h-px bg-border/60 my-2"></div>
                  
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground font-sans text-xs uppercase font-semibold tracking-wider">{t("workOrders:detail.financial.estimate")}</span>
                    <span className="font-bold">{wo.estimatedCost ? `${t("common:currency")} ${sarToJod(Number(wo.estimatedCost)).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3})}` : "—"}</span>
                  </div>
                  
                  <div className="flex justify-between items-center bg-muted/50 p-2 rounded border border-border/50 mt-2">
                    <span className="font-sans text-xs uppercase font-extrabold tracking-wider">{t("workOrders:detail.financial.finalTotal")}</span>
                    <span className="font-extrabold text-lg text-primary">
                       {wo.actualCost ? `${t("common:currency")} ${sarToJod(Number(wo.actualCost)).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3})}` : "—"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}
