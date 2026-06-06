import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetWorkOrder,
  useListInspections,
  useCreateInspection,
  useUpdateInspection,
  useListParts,
  useAddWorkOrderPart,
  useUpdateWorkOrderStatus,
  getGetWorkOrderQueryKey,
  useListWorkOrderParts,
  getListInspectionsQueryKey,
  getListPartsQueryKey,
  getListWorkOrderPartsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Car,
  Search,
  Plus,
  Check,
  AlertTriangle,
  X,
  Save,
  Package,
  ClipboardList,
  Wrench,
  AlertCircle
} from "lucide-react";

const CHECKLIST_ITEMS: Record<string, string[]> = {
  vito: [
    "engine_oil", "coolant", "brake_fluid", "air_filter", "fuel_filter",
    "glow_plugs", "turbo", "egr_valve", "dpf", "transmission_fluid",
    "brake_pads_front", "brake_pads_rear", "tires", "battery", "belts",
    "suspension", "steering", "ac", "all_lights", "obd_fault_scan",
  ],
  sprinter: [
    "engine_oil", "coolant", "brake_fluid", "air_filter", "fuel_filter",
    "glow_plugs", "turbo", "egr_valve", "dpf", "transmission_fluid",
    "brake_pads_front", "brake_pads_rear", "tires", "battery", "belts",
    "suspension", "steering", "ac", "all_lights", "obd_fault_scan",
    "rear_differential", "load_sensor", "leaf_springs", "sliding_door", "roof_condition",
  ],
  atego: [
    "engine_oil", "coolant", "brake_fluid", "air_filter", "fuel_filter",
    "glow_plugs", "turbo", "egr_valve", "dpf", "transmission_fluid",
    "brake_pads_front", "brake_pads_rear", "tires", "battery", "belts",
    "suspension", "steering", "ac", "all_lights", "obd_fault_scan",
    "air_brake_system", "air_tanks", "exhaust_brake", "adblue_system", "tachograph",
  ],
};

type ChecklistStatus = "ok" | "attention" | "repair";

const STATUS_BUTTONS: { value: ChecklistStatus; label: string; cls: string; activeCls: string }[] = [
  { value: "ok", label: "OK", cls: "hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 text-muted-foreground", activeCls: "bg-emerald-500 text-white border-emerald-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]" },
  { value: "attention", label: "WARN", cls: "hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 text-muted-foreground", activeCls: "bg-amber-500 text-white border-amber-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]" },
  { value: "repair", label: "FAIL", cls: "hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-muted-foreground", activeCls: "bg-red-600 text-white border-red-700 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]" },
];

const NEXT_STATUS: Record<string, { label: string; value: string }> = {
  new: { label: "BEGIN INSPECTION", value: "under_inspection" },
  under_inspection: { label: "REQUEST APPROVAL", value: "awaiting_approval" },
  in_repair: { label: "MARK FIXED / TEST", value: "ready_for_testing" },
  ready_for_testing: { label: "MARK COMPLETED", value: "ready_for_delivery" },
};

export default function TaskDetail() {
  const { id } = useParams();
  const workOrderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation(["mechanic", "common"]);
  const queryClient = useQueryClient();

  // Fetch work order and inspections
  const { data: wo, isLoading } = useGetWorkOrder(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getGetWorkOrderQueryKey(workOrderId) },
  });

  const { data: inspections } = useListInspections(
    { workOrderId },
    { query: { enabled: !!workOrderId, queryKey: getListInspectionsQueryKey({ workOrderId }) } }
  );

  // Parts search
  const [partSearch, setPartSearch] = useState("");
  const [showPartSearch, setShowPartSearch] = useState(false);
  const { data: partsResult } = useListParts(
    { search: partSearch, limit: 10 },
    { query: { enabled: showPartSearch && partSearch.length > 1, queryKey: getListPartsQueryKey({ search: partSearch, limit: 10 }) } }
  );

  const { data: parts } = useListWorkOrderParts(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getListWorkOrderPartsQueryKey(workOrderId) },
  });

  // Checklist state
  const vehicleType = (wo as any)?.vehicle?.type ?? "sprinter";
  const checklistItems = CHECKLIST_ITEMS[vehicleType] ?? CHECKLIST_ITEMS.sprinter;

  const [checklist, setChecklist] = useState<Record<string, ChecklistStatus>>({});
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [repairNotes, setRepairNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const existingInspection = (inspections as any[])?.[0];

  useEffect(() => {
    if (existingInspection) {
      setChecklist(existingInspection.checklist ?? {});
      setDiagnosisNotes(existingInspection.diagnosisNotes ?? "");
      setRepairNotes(existingInspection.repairNotes ?? "");
    }
  }, [existingInspection]);

  // Mutations
  const createInspection = useCreateInspection();
  const updateInspection = useUpdateInspection();
  const addPart = useAddWorkOrderPart();
  const updateStatus = useUpdateWorkOrderStatus();

  const handleChecklistToggle = (item: string, status: ChecklistStatus) => {
    setChecklist(prev => ({ ...prev, [item]: status }));
  };

  const handleSaveInspection = async () => {
    setSaving(true);
    const payload = {
      workOrderId,
      mechanicId: user?.id ?? 0,
      checklist,
      diagnosisNotes,
      repairNotes,
      photos: [],
    };

    try {
      if (existingInspection) {
        await new Promise<void>((res, rej) =>
          updateInspection.mutate({ id: existingInspection.id, data: payload as any }, {
            onSuccess: () => res(), onError: rej,
          })
        );
      } else {
        await new Promise<void>((res, rej) =>
          createInspection.mutate({ data: payload as any }, {
            onSuccess: () => res(), onError: rej,
          })
        );
      }
      queryClient.invalidateQueries({ queryKey: ["listInspections"] });
      toast({ title: t("mechanic:toast.inspectionSaved") });
    } catch {
      toast({ title: t("mechanic:toast.inspectionFailed"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPart = (part: any) => {
    const qty = 1; // Default to 1, could be enhanced with a prompt
    addPart.mutate({
      id: workOrderId,
      data: {
        partId: part.id,
        quantity: qty,
        unitPrice: Number(part.sellPrice),
      } as any,
    }, {
      onSuccess: () => {
        toast({ title: t("mechanic:toast.partAssigned", { name: part.name }) });
        setPartSearch("");
        setShowPartSearch(false);
        queryClient.invalidateQueries({ queryKey: ["listWorkOrderParts"] });
      },
      onError: () => toast({ title: t("mechanic:toast.partFailed"), variant: "destructive" }),
    });
  };

  const handleStatusUpdate = (newStatus: string) => {
    updateStatus.mutate({ id: workOrderId, data: { status: newStatus as any } }, {
      onSuccess: () => {
        toast({ title: t("mechanic:toast.statusAdvanced") });
        queryClient.invalidateQueries({ queryKey: getGetWorkOrderQueryKey(workOrderId) });
      },
      onError: () => toast({ title: t("mechanic:toast.statusFailed"), variant: "destructive" }),
    });
  };

  const completedItems = Object.keys(checklist).length;
  const repairItems = Object.values(checklist).filter(v => v === "repair").length;
  const attentionItems = Object.values(checklist).filter(v => v === "attention").length;

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-[120px] w-full" />
      <Skeleton className="h-[400px] w-full" />
    </div>
  );

  if (!wo) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <Wrench className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-lg font-medium text-foreground">{t("mechanic:detail.notFound")}</p>
      <Link href="/mechanic/dashboard">
        <Button variant="outline" className="mt-4 font-bold tracking-wide">{t("mechanic:detail.returnToWorkspace")}</Button>
      </Link>
    </div>
  );

  const nextStep = NEXT_STATUS[wo.status as string];
  const isUrgent = wo.priority === 'urgent' || wo.priority === 'vip';

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link href="/mechanic/dashboard">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground font-semibold text-xs tracking-wider">
              <ArrowLeft className="w-4 h-4 me-1 rtl-mirror" /> {t("mechanic:detail.myTasks")}
            </Button>
          </Link>
          <div className="flex items-center gap-3">
             <h1 className="text-4xl font-extrabold tracking-tight font-mono">{wo.orderNumber}</h1>
             {isUrgent && <AlertTriangle className="w-6 h-6 text-amber-500" />}
          </div>
          <div className="flex gap-2 mt-3 flex-wrap items-center">
            <Badge variant="outline" className="text-xs px-2.5 py-0.5 uppercase tracking-wider font-bold bg-background shadow-sm border-border/60">
              {t(`common:status.${wo.status}`)}
            </Badge>
            <Badge variant="secondary" className="text-xs px-2.5 py-0.5 uppercase tracking-wider font-bold">
              {(wo as any).vehicle?.type}
            </Badge>
            <span className="font-mono text-sm font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{(wo as any).vehicle?.plate}</span>
          </div>
        </div>

        <div className="flex gap-2 shrink-0 bg-card p-2 rounded-lg border border-border/60 shadow-sm">
          <Button onClick={handleSaveInspection} disabled={saving} variant="outline" className="font-bold text-xs tracking-wider shadow-sm">
            <Save className="w-3.5 h-3.5 me-1.5" />
            {saving ? t("common:actions.saving") : t("mechanic:detail.saveDraft")}
          </Button>
          {nextStep && (
            <Button
              onClick={() => handleStatusUpdate(nextStep.value)}
              disabled={updateStatus.isPending}
              className="font-bold text-xs tracking-wider shadow-sm"
            >
              <Check className="w-3.5 h-3.5 me-1.5" />
              {t(`mechanic:nextAction.${wo.status}`)}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Left Col: Context & Notes */}
         <div className="space-y-6">
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-primary" /> {t("mechanic:detail.taskContext")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-5">
                <div className="flex flex-col">
                   <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">{t("mechanic:detail.clientComplaint")}</span>
                   <div className="bg-muted/30 p-3 rounded-md border border-border/50 text-sm leading-relaxed text-foreground font-medium">
                      {wo.customerComplaint || <span className="text-muted-foreground italic font-normal">{t("mechanic:detail.noComplaint")}</span>}
                   </div>
                </div>
                
                {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                   <div className="border-t border-border/50 pt-4">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2 block">{t("mechanic:detail.authorizedServices")}</span>
                      <div className="flex flex-wrap gap-1.5">
                         {(wo.serviceTypes as string[]).map(s => (
                           <Badge key={s} variant="secondary" className="uppercase font-bold tracking-wider text-[10px]">
                             {t(`mechanic:serviceTypes.${s}`, s.replace(/_/g, " "))}
                           </Badge>
                         ))}
                      </div>
                   </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-primary" /> {t("mechanic:detail.technicalNotes")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="flex flex-col">
                   <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5 flex justify-between">
                      {t("mechanic:detail.diagnostics")}
                      {diagnosisNotes.length > 0 && <Check className="w-3 h-3 text-emerald-500" />}
                   </label>
                   <textarea
                     className="w-full min-h-[120px] text-sm bg-background border border-border/60 rounded-md p-3 resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm"
                     placeholder={t("mechanic:detail.diagnosticsPlaceholder")}
                     value={diagnosisNotes}
                     onChange={e => setDiagnosisNotes(e.target.value)}
                   />
                </div>
                <div className="flex flex-col">
                   <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5 flex justify-between">
                      {t("mechanic:detail.repairExecution")}
                      {repairNotes.length > 0 && <Check className="w-3 h-3 text-emerald-500" />}
                   </label>
                   <textarea
                     className="w-full min-h-[120px] text-sm bg-background border border-border/60 rounded-md p-3 resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm"
                     placeholder={t("mechanic:detail.repairPlaceholder")}
                     value={repairNotes}
                     onChange={e => setRepairNotes(e.target.value)}
                   />
                </div>
              </CardContent>
            </Card>
         </div>

         {/* Right Col: Inspection & Parts */}
         <div className="lg:col-span-2 space-y-6">
            
            {/* Structured Checklist */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-primary" /> {t("mechanic:inspection.title")}
                </CardTitle>
                <div className="flex gap-2.5 text-[10px] font-mono tracking-widest font-bold">
                  <span className="text-muted-foreground">{t("mechanic:inspection.checked", { done: completedItems, total: checklistItems.length })}</span>
                  {repairItems > 0 && <span className="text-red-500">{t("mechanic:inspection.fail", { count: repairItems })}</span>}
                  {attentionItems > 0 && <span className="text-amber-500">{t("mechanic:inspection.warn", { count: attentionItems })}</span>}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border/50">
                   <div className="divide-y divide-border/50">
                      {checklistItems.slice(0, Math.ceil(checklistItems.length / 2)).map(item => {
                        const status = checklist[item];
                        return (
                           <div key={item} className={`flex items-center justify-between p-3 transition-colors ${
                             status === "ok" ? "bg-emerald-50/50" :
                             status === "attention" ? "bg-amber-50/50" :
                             status === "repair" ? "bg-red-50/50" :
                             "hover:bg-muted/20"
                           }`}>
                             <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                               {t(`mechanic:checklist.${item}`, item.replace(/_/g, " "))}
                             </span>
                             <div className="flex gap-1 bg-muted/50 p-1 rounded border border-border/50">
                               {STATUS_BUTTONS.map(btn => {
                                  const isActive = status === btn.value;
                                  return (
                                     <button
                                       key={btn.value}
                                       onClick={() => handleChecklistToggle(item, btn.value)}
                                       className={`text-[9px] px-2 py-1 rounded-sm font-extrabold uppercase tracking-widest transition-all ${
                                         isActive ? btn.activeCls : btn.cls
                                       }`}
                                     >
                                       {t(`mechanic:statusButtons.${btn.value}`)}
                                     </button>
                                  );
                               })}
                             </div>
                           </div>
                        );
                      })}
                   </div>
                   <div className="divide-y divide-border/50">
                      {checklistItems.slice(Math.ceil(checklistItems.length / 2)).map(item => {
                        const status = checklist[item];
                        return (
                           <div key={item} className={`flex items-center justify-between p-3 transition-colors ${
                             status === "ok" ? "bg-emerald-50/50" :
                             status === "attention" ? "bg-amber-50/50" :
                             status === "repair" ? "bg-red-50/50" :
                             "hover:bg-muted/20"
                           }`}>
                             <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                               {t(`mechanic:checklist.${item}`, item.replace(/_/g, " "))}
                             </span>
                             <div className="flex gap-1 bg-muted/50 p-1 rounded border border-border/50">
                               {STATUS_BUTTONS.map(btn => {
                                  const isActive = status === btn.value;
                                  return (
                                     <button
                                       key={btn.value}
                                       onClick={() => handleChecklistToggle(item, btn.value)}
                                       className={`text-[9px] px-2 py-1 rounded-sm font-extrabold uppercase tracking-widest transition-all ${
                                         isActive ? btn.activeCls : btn.cls
                                       }`}
                                     >
                                       {t(`mechanic:statusButtons.${btn.value}`)}
                                     </button>
                                  );
                               })}
                             </div>
                           </div>
                        );
                      })}
                   </div>
                </div>
              </CardContent>
            </Card>

            {/* Parts Tool */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" /> {t("mechanic:parts.title")}
                </CardTitle>
                <Button size="sm" variant="ghost" className="h-7 text-[10px] font-bold tracking-wider px-2" onClick={() => setShowPartSearch(!showPartSearch)}>
                  <Plus className="w-3 h-3 me-1" /> {t("mechanic:parts.requisition")}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {showPartSearch && (
                  <div className="p-4 bg-muted/20 border-b border-border/50">
                    <div className="relative shadow-sm">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        className="ps-9 h-10 bg-background border-border/60 font-mono text-sm uppercase placeholder:normal-case focus-visible:ring-primary"
                        placeholder={t("mechanic:parts.searchPlaceholder")}
                        value={partSearch}
                        onChange={e => setPartSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                    {partSearch.length > 1 && (
                      <div className="mt-2 border rounded-md overflow-hidden bg-background shadow-md">
                        {partsResult?.slice(0, 5).map((part: any) => (
                          <div
                            key={part.id}
                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 border-b border-border/50 last:border-0 transition-colors"
                          >
                            <div className="flex flex-col">
                              <span className="font-bold text-sm text-foreground">{part.name}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                 <span className="text-[10px] font-mono tracking-widest text-muted-foreground bg-muted px-1.5 rounded">{part.partNumber}</span>
                                 <span className="text-[10px] uppercase font-bold text-muted-foreground">{part.brand}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="flex flex-col items-end">
                                 <span className={`font-mono font-bold text-xs ${part.isLowStock ? 'text-destructive' : 'text-foreground'}`}>
                                    {t("mechanic:parts.inStock", { count: part.quantityInStock })}
                                 </span>
                                 {part.isLowStock && <span className="text-[9px] uppercase font-bold text-destructive">{t("mechanic:parts.lowLevel")}</span>}
                              </div>
                              <Button size="sm" onClick={() => handleAddPart(part)} disabled={part.quantityInStock <= 0} className="font-bold text-[10px] tracking-wider h-7 px-3">
                                 {t("mechanic:parts.add")}
                              </Button>
                            </div>
                          </div>
                        ))}
                        {partsResult?.length === 0 && (
                          <p className="px-4 py-4 text-center text-sm font-medium text-muted-foreground">{t("mechanic:parts.noMatching")}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
                
                {parts && (parts as any[]).length > 0 ? (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-4 py-2 w-16 text-center">{t("mechanic:parts.qty")}</th>
                           <th className="px-4 py-2 border-s border-border/30 text-start">{t("mechanic:parts.componentRef")}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40 font-mono text-xs">
                        {(parts as any[]).map((p: any) => (
                           <tr key={p.id} className="hover:bg-muted/20">
                              <td className="px-4 py-3 text-center font-bold text-sm bg-muted/20">{p.quantity}</td>
                              <td className="px-4 py-3 border-s border-border/30">
                                 <div className="flex items-center justify-between font-sans">
                                    <div className="flex flex-col">
                                       <span className="font-bold text-sm text-foreground">{p.part?.name ?? "—"}</span>
                                       <span className="text-[10px] text-muted-foreground font-mono mt-0.5">{p.part?.partNumber}</span>
                                    </div>
                                    <Badge variant="outline" className="text-[9px] bg-background">{t("mechanic:parts.assigned")}</Badge>
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                     <Package className="w-8 h-8 mx-auto opacity-30 mb-2" />
                     <p className="text-sm font-medium">{t("mechanic:parts.noParts")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}
