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
  AlertCircle,
  FileDigit,
  Cpu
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
  { value: "ok", label: "OK", cls: "hover:bg-emerald-100 hover:text-emerald-800 hover:border-emerald-300 text-muted-foreground", activeCls: "bg-emerald-500 text-white border-emerald-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)] ring-1 ring-emerald-500/50" },
  { value: "attention", label: "WARN", cls: "hover:bg-amber-100 hover:text-amber-800 hover:border-amber-300 text-muted-foreground", activeCls: "bg-amber-500 text-white border-amber-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)] ring-1 ring-amber-500/50" },
  { value: "repair", label: "FAIL", cls: "hover:bg-red-100 hover:text-red-800 hover:border-red-300 text-muted-foreground", activeCls: "bg-destructive text-white border-destructive shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)] ring-1 ring-destructive/50" },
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
    const qty = 1; 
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
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-6">
      <Skeleton className="h-16 w-64 mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Skeleton className="h-[400px] w-full" />
        <Skeleton className="h-[600px] w-full lg:col-span-2" />
      </div>
    </div>
  );

  if (!wo) return (
    <div className="p-12 text-center flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in">
      <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
        <Wrench className="w-10 h-10 text-muted-foreground" />
      </div>
      <h2 className="text-2xl font-extrabold text-foreground tracking-tight mb-2">{t("mechanic:detail.notFound")}</h2>
      <p className="text-muted-foreground font-medium mb-6">The task you are looking for does not exist or has been removed.</p>
      <Link href="/mechanic/dashboard">
        <Button className="font-extrabold tracking-widest text-xs uppercase h-12 px-8">
          {t("mechanic:detail.returnToWorkspace")}
        </Button>
      </Link>
    </div>
  );

  const nextStep = NEXT_STATUS[wo.status as string];
  const isUrgent = wo.priority === 'urgent' || wo.priority === 'vip';

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8 pb-32 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <Link href="/mechanic/dashboard">
            <Button variant="ghost" size="sm" className="-ms-3 mb-4 text-muted-foreground font-bold text-xs uppercase tracking-widest hover:bg-muted/50 transition-colors">
              <ArrowLeft className="w-4 h-4 me-2 rtl-mirror" /> {t("mechanic:detail.myTasks")}
            </Button>
          </Link>
          <div className="flex items-center gap-4 mb-3">
             <div className="w-12 h-12 bg-primary/10 rounded flex items-center justify-center shrink-0 border border-primary/20">
               <FileDigit className="w-6 h-6 text-primary" />
             </div>
             <div>
               <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter font-mono text-foreground leading-none">{wo.orderNumber}</h1>
               {isUrgent && (
                 <div className="flex items-center gap-1.5 mt-2 text-destructive font-bold text-xs uppercase tracking-widest">
                   <AlertTriangle className="w-4 h-4" /> URGENT PRIORITY
                 </div>
               )}
             </div>
          </div>
          <div className="flex gap-3 mt-4 flex-wrap items-center">
            <Badge variant="outline" className="text-[10px] px-3 py-1 uppercase tracking-widest font-extrabold bg-background shadow-sm border-border">
              {t(`common:status.${wo.status}`)}
            </Badge>
            <Badge variant="secondary" className="text-[10px] px-3 py-1 uppercase tracking-widest font-extrabold">
              {(wo as any).vehicle?.type}
            </Badge>
            <div className="flex items-center gap-2 bg-muted px-3 py-1 rounded border border-border shadow-sm">
              <Car className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="font-mono text-xs font-bold">{(wo as any).vehicle?.plate}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 shrink-0 bg-card p-3 rounded-lg border border-border shadow-md">
          <Button 
            onClick={handleSaveInspection} 
            disabled={saving} 
            variant="outline" 
            className="font-extrabold text-[11px] uppercase tracking-widest shadow-sm h-11 px-5 hover:bg-muted/50 transition-colors"
          >
            <Save className="w-4 h-4 me-2 text-muted-foreground" />
            {saving ? t("common:actions.saving") : t("mechanic:detail.saveDraft")}
          </Button>
          {nextStep && (
            <Button
              onClick={() => handleStatusUpdate(nextStep.value)}
              disabled={updateStatus.isPending}
              className="font-extrabold text-[11px] uppercase tracking-widest shadow-sm h-11 px-6 bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:shadow-lg"
            >
              <Check className="w-4 h-4 me-2" />
              {t(`mechanic:nextAction.${wo.status}`)}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {/* Left Col: Context & Notes */}
         <div className="space-y-8">
            <Card className="shadow-md border-border/80 overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-extrabold flex items-center gap-2.5">
                  <ClipboardList className="w-4 h-4 text-primary" /> {t("mechanic:detail.taskContext")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="flex flex-col">
                   <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-2 flex items-center gap-2">
                     <AlertCircle className="w-3 h-3" /> {t("mechanic:detail.clientComplaint")}
                   </span>
                   <div className="bg-background p-4 rounded-md border-l-4 border-l-amber-500 border-y border-r border-border shadow-sm text-sm leading-relaxed text-foreground font-medium">
                      {wo.customerComplaint || <span className="text-muted-foreground italic font-normal">{t("mechanic:detail.noComplaint")}</span>}
                   </div>
                </div>
                
                {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                   <div className="border-t border-border/50 pt-5">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-3 block flex items-center gap-2">
                        <Wrench className="w-3 h-3" /> {t("mechanic:detail.authorizedServices")}
                      </span>
                      <div className="flex flex-wrap gap-2">
                         {(wo.serviceTypes as string[]).map(s => (
                           <Badge key={s} variant="secondary" className="uppercase font-extrabold tracking-widest text-[9px] px-2.5 py-1 bg-muted/80 text-foreground border border-border">
                             {t(`mechanic:serviceTypes.${s}`, s.replace(/_/g, " "))}
                           </Badge>
                         ))}
                      </div>
                   </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-md border-border/80 overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-extrabold flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-primary" /> {t("mechanic:detail.technicalNotes")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="flex flex-col group">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-2 flex justify-between items-center">
                      {t("mechanic:detail.diagnostics")}
                      {diagnosisNotes.length > 0 && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                   </label>
                   <textarea
                     className="w-full min-h-[140px] text-sm bg-background border border-border rounded-md p-4 resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm font-mono transition-shadow group-focus-within:shadow-md"
                     placeholder={t("mechanic:detail.diagnosticsPlaceholder")}
                     value={diagnosisNotes}
                     onChange={e => setDiagnosisNotes(e.target.value)}
                   />
                </div>
                <div className="flex flex-col group border-t border-border/50 pt-5">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mb-2 flex justify-between items-center">
                      {t("mechanic:detail.repairExecution")}
                      {repairNotes.length > 0 && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                   </label>
                   <textarea
                     className="w-full min-h-[140px] text-sm bg-background border border-border rounded-md p-4 resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm font-mono transition-shadow group-focus-within:shadow-md"
                     placeholder={t("mechanic:detail.repairPlaceholder")}
                     value={repairNotes}
                     onChange={e => setRepairNotes(e.target.value)}
                   />
                </div>
              </CardContent>
            </Card>
         </div>

         {/* Right Col: Inspection & Parts */}
         <div className="lg:col-span-2 space-y-8">
            
            {/* Structured Checklist */}
            <Card className="shadow-md border-border/80 overflow-hidden">
              <CardHeader className="bg-zinc-950 pb-5 border-b border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle className="text-xs uppercase tracking-widest text-zinc-400 font-extrabold flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-primary" /> {t("mechanic:inspection.title")}
                </CardTitle>
                <div className="flex gap-3 text-[11px] font-mono tracking-widest font-extrabold">
                  <div className="bg-zinc-900 px-3 py-1.5 rounded text-zinc-300 border border-zinc-800 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    {t("mechanic:inspection.checked", { done: completedItems, total: checklistItems.length })}
                  </div>
                  {repairItems > 0 && (
                    <div className="bg-red-950/50 px-3 py-1.5 rounded text-red-500 border border-red-900/50 flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5" />
                      {t("mechanic:inspection.fail", { count: repairItems })}
                    </div>
                  )}
                  {attentionItems > 0 && (
                    <div className="bg-amber-950/50 px-3 py-1.5 rounded text-amber-500 border border-amber-900/50 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {t("mechanic:inspection.warn", { count: attentionItems })}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0 bg-card">
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/50">
                   <div className="divide-y divide-border/50">
                      {checklistItems.slice(0, Math.ceil(checklistItems.length / 2)).map(item => {
                        const status = checklist[item];
                        return (
                           <div key={item} className={`flex items-center justify-between p-4 transition-colors ${
                             status === "ok" ? "bg-emerald-50/40 dark:bg-emerald-950/20" :
                             status === "attention" ? "bg-amber-50/40 dark:bg-amber-950/20" :
                             status === "repair" ? "bg-red-50/40 dark:bg-red-950/20" :
                             "hover:bg-muted/30"
                           }`}>
                             <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                               {t(`mechanic:checklist.${item}`, item.replace(/_/g, " "))}
                             </span>
                             <div className="flex gap-1.5 bg-background p-1.5 rounded-md border border-border shadow-sm">
                               {STATUS_BUTTONS.map(btn => {
                                  const isActive = status === btn.value;
                                  return (
                                     <button
                                       key={btn.value}
                                       onClick={() => handleChecklistToggle(item, btn.value)}
                                       className={`text-[9px] px-3 py-1.5 rounded font-extrabold uppercase tracking-widest transition-all ${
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
                           <div key={item} className={`flex items-center justify-between p-4 transition-colors ${
                             status === "ok" ? "bg-emerald-50/40 dark:bg-emerald-950/20" :
                             status === "attention" ? "bg-amber-50/40 dark:bg-amber-950/20" :
                             status === "repair" ? "bg-red-50/40 dark:bg-red-950/20" :
                             "hover:bg-muted/30"
                           }`}>
                             <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                               {t(`mechanic:checklist.${item}`, item.replace(/_/g, " "))}
                             </span>
                             <div className="flex gap-1.5 bg-background p-1.5 rounded-md border border-border shadow-sm">
                               {STATUS_BUTTONS.map(btn => {
                                  const isActive = status === btn.value;
                                  return (
                                     <button
                                       key={btn.value}
                                       onClick={() => handleChecklistToggle(item, btn.value)}
                                       className={`text-[9px] px-3 py-1.5 rounded font-extrabold uppercase tracking-widest transition-all ${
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
            <Card className="shadow-md border-border/80 overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-extrabold flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-primary" /> {t("mechanic:parts.title")}
                </CardTitle>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className={`h-8 text-[10px] font-extrabold tracking-widest px-4 uppercase shadow-sm transition-colors ${showPartSearch ? 'bg-primary text-primary-foreground border-primary hover:bg-primary/90' : 'hover:bg-muted'}`} 
                  onClick={() => setShowPartSearch(!showPartSearch)}
                >
                  <Plus className={`w-3.5 h-3.5 me-1.5 transition-transform ${showPartSearch ? 'rotate-45' : ''}`} /> 
                  {t("mechanic:parts.requisition")}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {showPartSearch && (
                  <div className="p-5 bg-muted/20 border-b border-border animate-in slide-in-from-top-2 duration-300">
                    <div className="relative shadow-sm rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-primary/50 transition-shadow">
                      <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none bg-muted/50 border-r border-border px-3">
                        <Search className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <Input
                        className="ps-14 h-12 bg-background border-border font-mono text-sm uppercase placeholder:normal-case focus-visible:ring-0 rounded-none border-0"
                        placeholder={t("mechanic:parts.searchPlaceholder")}
                        value={partSearch}
                        onChange={e => setPartSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                    {partSearch.length > 1 && (
                      <div className="mt-3 border border-border/80 rounded-lg overflow-hidden bg-card shadow-lg">
                        {partsResult && partsResult.length > 0 ? (
                          partsResult.slice(0, 5).map((part: any) => (
                            <div
                              key={part.id}
                              className="w-full flex items-center justify-between p-4 hover:bg-muted/50 border-b border-border/50 last:border-0 transition-colors"
                            >
                              <div className="flex flex-col">
                                <span className="font-extrabold text-sm text-foreground uppercase">{part.name}</span>
                                <div className="flex items-center gap-3 mt-1.5">
                                   <span className="text-[10px] font-mono tracking-widest text-foreground font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{part.partNumber}</span>
                                   <span className="text-[10px] uppercase font-bold text-muted-foreground">{part.brand}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-5">
                                <div className="flex flex-col items-end">
                                   <span className={`font-mono font-bold text-xs ${part.quantityInStock <= 0 ? 'text-destructive' : part.isLowStock ? 'text-amber-500' : 'text-emerald-500'}`}>
                                      {t("mechanic:parts.inStock", { count: part.quantityInStock })}
                                   </span>
                                   {part.isLowStock && part.quantityInStock > 0 && <span className="text-[9px] uppercase font-extrabold text-amber-500 mt-0.5 tracking-widest">{t("mechanic:parts.lowLevel")}</span>}
                                </div>
                                <Button 
                                  size="sm" 
                                  onClick={() => handleAddPart(part)} 
                                  disabled={part.quantityInStock <= 0} 
                                  className="font-extrabold text-[10px] tracking-widest h-8 px-4 uppercase shadow-sm"
                                >
                                   {t("mechanic:parts.add")}
                                </Button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-6 text-center text-sm font-medium text-muted-foreground">
                            No parts found matching "{partSearch}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-0">
                  {parts && parts.length > 0 ? (
                    <table className="w-full text-sm">
                       <thead>
                          <tr className="bg-muted/30">
                             <th className="text-start p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Part Details</th>
                             <th className="text-center p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Qty</th>
                             <th className="text-end p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Status</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-border/50">
                          {parts.map((wp: any) => (
                             <tr key={wp.id} className="hover:bg-muted/20 transition-colors">
                                <td className="p-4">
                                   <div className="flex flex-col">
                                      <span className="font-bold text-sm text-foreground uppercase">{wp.part?.name}</span>
                                      <span className="text-[10px] font-mono text-muted-foreground tracking-widest mt-1 font-bold">{wp.part?.partNumber}</span>
                                   </div>
                                </td>
                                <td className="p-4 text-center">
                                   <span className="font-mono font-extrabold text-sm bg-muted/50 px-3 py-1 rounded border border-border/50">{wp.quantity}</span>
                                </td>
                                <td className="p-4 text-end">
                                   <Badge variant="outline" className="text-[9px] uppercase tracking-widest font-bold bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                      Assigned
                                   </Badge>
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-card">
                       <Package className="w-10 h-10 mb-4 opacity-20" />
                       <span className="text-sm font-bold uppercase tracking-widest">{t("mechanic:parts.noParts")}</span>
                       <span className="text-xs mt-2 opacity-70">Use the requisition tool to add parts</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}
