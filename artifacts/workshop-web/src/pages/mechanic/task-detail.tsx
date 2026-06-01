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
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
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

const STATUS_BUTTONS: { value: ChecklistStatus; label: string; cls: string }[] = [
  { value: "ok", label: "OK", cls: "bg-emerald-100 text-emerald-700 border-emerald-300 hover:bg-emerald-200" },
  { value: "attention", label: "!", cls: "bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200" },
  { value: "repair", label: "Fix", cls: "bg-red-100 text-red-700 border-red-300 hover:bg-red-200" },
];

const NEXT_STATUS: Record<string, { label: string; value: string }> = {
  new: { label: "Start Inspection", value: "under_inspection" },
  under_inspection: { label: "Send for Approval", value: "awaiting_approval" },
  in_repair: { label: "Ready for Testing", value: "ready_for_testing" },
  ready_for_testing: { label: "Ready for Delivery", value: "ready_for_delivery" },
};

export default function TaskDetail() {
  const { id } = useParams();
  const workOrderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch work order and inspections
  const { data: wo, isLoading } = useGetWorkOrder(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getGetWorkOrderQueryKey(workOrderId) },
  });

  const { data: inspections } = useListInspections(
    { workOrderId },
    { query: { enabled: !!workOrderId } }
  );

  // Parts search
  const [partSearch, setPartSearch] = useState("");
  const [showPartSearch, setShowPartSearch] = useState(false);
  const { data: partsResult } = useListParts(
    { search: partSearch, limit: 10 },
    { query: { enabled: showPartSearch && partSearch.length > 1 } }
  );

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
      toast({ title: "Inspection saved" });
    } catch {
      toast({ title: "Failed to save inspection", variant: "destructive" });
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
        toast({ title: `${part.name} added to work order` });
        setPartSearch("");
        setShowPartSearch(false);
        queryClient.invalidateQueries({ queryKey: ["listWorkOrderParts", workOrderId] });
      },
      onError: () => toast({ title: "Failed to add part", variant: "destructive" }),
    });
  };

  const handleStatusUpdate = (newStatus: string) => {
    updateStatus.mutate({ id: workOrderId, data: { status: newStatus as any } }, {
      onSuccess: () => {
        toast({ title: "Status updated" });
        queryClient.invalidateQueries({ queryKey: getGetWorkOrderQueryKey(workOrderId) });
      },
      onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
    });
  };

  const completedItems = Object.keys(checklist).length;
  const repairItems = Object.values(checklist).filter(v => v === "repair").length;
  const attentionItems = Object.values(checklist).filter(v => v === "attention").length;

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-[200px] w-full" />
      <Skeleton className="h-[400px] w-full" />
    </div>
  );

  if (!wo) return (
    <div className="p-8 text-center text-muted-foreground">
      Task not found.{" "}
      <Link href="/mechanic/dashboard"><span className="text-primary hover:underline cursor-pointer">Back to dashboard</span></Link>
    </div>
  );

  const nextStep = NEXT_STATUS[wo.status as string];

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/mechanic/dashboard">
          <Button variant="ghost" className="-ml-3 -mt-1 mb-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
          </Button>
        </Link>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight font-mono">{wo.orderNumber}</h1>
            <div className="flex gap-2 mt-1 flex-wrap">
              <Badge variant="outline" className="capitalize">{wo.status?.replace(/_/g, " ")}</Badge>
              <Badge variant="outline" className="capitalize">{(wo as any).vehicle?.type}</Badge>
              <Badge variant="outline">{(wo as any).vehicle?.plate}</Badge>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveInspection} disabled={saving} size="sm">
              <Save className="w-4 h-4 mr-1" />
              {saving ? "Saving..." : "Save Inspection"}
            </Button>
            {nextStep && (
              <Button
                onClick={() => handleStatusUpdate(nextStep.value)}
                disabled={updateStatus.isPending}
                size="sm"
                variant="outline"
              >
                <Check className="w-4 h-4 mr-1" />
                {nextStep.label}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Vehicle + Complaint */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Car className="w-4 h-4 text-muted-foreground" /> Vehicle
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plate</span>
              <span className="font-medium">{(wo as any).vehicle?.plate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Model</span>
              <span className="capitalize">{(wo as any).vehicle?.type} {(wo as any).vehicle?.subModel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Year</span>
              <span>{(wo as any).vehicle?.year}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mileage</span>
              <span>{(wo as any).vehicle?.currentMileage?.toLocaleString() ?? "—"} km</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Customer Complaint</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {wo.customerComplaint || "No complaint recorded"}
            </p>
            {wo.receptionNotes && (
              <div className="mt-3 border-t pt-3">
                <p className="text-xs text-muted-foreground mb-1">Reception Notes</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{wo.receptionNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Inspection Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm">
              Inspection Checklist — {vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)}
            </CardTitle>
            <div className="flex gap-2 text-xs">
              <span className="text-muted-foreground">{completedItems}/{checklistItems.length} checked</span>
              {repairItems > 0 && (
                <span className="text-red-600 font-medium">{repairItems} repairs needed</span>
              )}
              {attentionItems > 0 && (
                <span className="text-amber-600 font-medium">{attentionItems} attention</span>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {checklistItems.map(item => {
              const status = checklist[item];
              return (
                <div key={item} className={`flex items-center justify-between px-3 py-2 rounded-md border transition-colors ${
                  status === "ok" ? "border-emerald-200 bg-emerald-50" :
                  status === "attention" ? "border-amber-200 bg-amber-50" :
                  status === "repair" ? "border-red-200 bg-red-50" :
                  "border-border"
                }`}>
                  <span className={`text-xs font-medium capitalize ${
                    status === "ok" ? "text-emerald-700" :
                    status === "attention" ? "text-amber-700" :
                    status === "repair" ? "text-red-700" :
                    "text-foreground"
                  }`}>
                    {item.replace(/_/g, " ")}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    {STATUS_BUTTONS.map(btn => (
                      <button
                        key={btn.value}
                        onClick={() => handleChecklistToggle(item, btn.value)}
                        className={`text-[10px] px-1.5 py-0.5 rounded border font-medium transition-colors ${
                          status === btn.value
                            ? btn.cls
                            : "border-border text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                    {status && (
                      <button
                        onClick={() => setChecklist(prev => { const n = { ...prev }; delete n[item]; return n; })}
                        className="text-muted-foreground hover:text-foreground ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Diagnosis Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className="w-full min-h-[100px] text-sm bg-background border rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="What did you find during inspection?"
              value={diagnosisNotes}
              onChange={e => setDiagnosisNotes(e.target.value)}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Repair Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className="w-full min-h-[100px] text-sm bg-background border rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Work performed, parts replaced..."
              value={repairNotes}
              onChange={e => setRepairNotes(e.target.value)}
            />
          </CardContent>
        </Card>
      </div>

      {/* Parts */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Package className="w-4 h-4 text-muted-foreground" /> Parts Used
            </CardTitle>
            <Button size="sm" variant="outline" onClick={() => setShowPartSearch(!showPartSearch)}>
              <Plus className="w-4 h-4 mr-1" /> Add Part
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showPartSearch && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search parts by name or number..."
                  value={partSearch}
                  onChange={e => setPartSearch(e.target.value)}
                  autoFocus
                />
              </div>
              {partSearch.length > 1 && (
                <div className="border rounded-md overflow-hidden">
                  {partsResult?.slice(0, 6).map((part: any) => (
                    <button
                      key={part.id}
                      className="w-full text-left px-4 py-2 hover:bg-muted/50 border-b last:border-0 transition-colors"
                      onClick={() => handleAddPart(part)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium">{part.name}</p>
                          <p className="text-xs text-muted-foreground">{part.partNumber} · {part.brand}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">SAR {Number(part.sellPrice).toLocaleString()}</p>
                          <p className={`text-xs ${part.isLowStock ? "text-red-600" : "text-muted-foreground"}`}>
                            {part.isLowStock ? (
                              <><AlertTriangle className="w-3 h-3 inline" /> {part.quantityInStock} left</>
                            ) : `${part.quantityInStock} in stock`}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                  {partsResult?.length === 0 && (
                    <p className="px-4 py-3 text-sm text-muted-foreground">No parts found</p>
                  )}
                </div>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Parts added here are deducted from inventory and recorded against this work order.
          </p>
        </CardContent>
      </Card>

      {/* Save bar */}
      <div className="flex justify-between items-center border-t pt-4">
        <p className="text-sm text-muted-foreground">
          {existingInspection ? "Last saved — update and save to persist changes" : "Not yet saved"}
        </p>
        <div className="flex gap-2">
          <Button onClick={handleSaveInspection} disabled={saving}>
            <Save className="w-4 h-4 mr-1" />
            {saving ? "Saving..." : "Save Inspection"}
          </Button>
          {nextStep && (
            <Button onClick={() => handleStatusUpdate(nextStep.value)} disabled={updateStatus.isPending} variant="outline">
              {nextStep.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
