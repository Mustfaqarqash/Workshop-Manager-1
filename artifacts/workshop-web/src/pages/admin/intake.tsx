import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCustomers,
  useCreateCustomer,
  useListVehicles,
  useCreateVehicle,
  useListStaff,
  useCreateWorkOrder,
  useListParts,
  useAddWorkOrderPart,
  useCreateInspection,
  getListPartsQueryKey,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { sarToJod } from "@/lib/currency";
import {
  Search,
  Check,
  ChevronRight,
  User,
  Car,
  Users,
  ClipboardList,
  Plus,
  X,
  Wrench,
  Package,
  AlertCircle,
  AlertTriangle,
  Cpu,
} from "lucide-react";

const STEPS = [
  { icon: User, key: "customer" },
  { icon: Car, key: "vehicle" },
  { icon: Users, key: "mechanic" },
  { icon: ClipboardList, key: "order" },
  { icon: AlertCircle, key: "inspection" },
  { icon: Package, key: "parts" },
];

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

const STATUS_BUTTONS: { value: ChecklistStatus; cls: string; activeCls: string }[] = [
  { value: "ok", cls: "hover:bg-emerald-100 hover:text-emerald-800 hover:border-emerald-300 text-muted-foreground", activeCls: "bg-emerald-500 text-white border-emerald-600 ring-1 ring-emerald-500/50" },
  { value: "attention", cls: "hover:bg-amber-100 hover:text-amber-800 hover:border-amber-300 text-muted-foreground", activeCls: "bg-amber-500 text-white border-amber-600 ring-1 ring-amber-500/50" },
  { value: "repair", cls: "hover:bg-red-100 hover:text-red-800 hover:border-red-300 text-muted-foreground", activeCls: "bg-destructive text-white border-destructive ring-1 ring-destructive/50" },
];

type PendingPart = {
  partId: number;
  name: string;
  partNumber: string;
  quantity: number;
  unitPrice: number;
};

const SERVICE_TYPES = [
  "oil_change", "engine_service", "electrical", "ecu_programming",
  "brake_service", "suspension", "transmission", "turbo_service",
  "egr_service", "dpf_clean", "ac_service", "tires", "body_repair", "other",
];

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50",
  busy: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/50",
  on_leave: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50",
};

export default function Intake() {
  const { t } = useTranslation(["intake", "mechanic", "common"]);
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Step 1 state
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    fullName: "", phone: "", address: "", city: "", customerType: "individual", companyName: "", taxNumber: "", notes: "",
  });

  // Step 2 state
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [showNewVehicle, setShowNewVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    type: "sprinter", subModel: "", year: new Date().getFullYear(), plate: "",
    vin: "", color: "", currentMileage: "", gearboxType: "manual",
  });

  // Step 3 state
  const [selectedMechanicIds, setSelectedMechanicIds] = useState<number[]>([]);

  // Step 4 state
  const [order, setOrder] = useState({
    serviceTypes: [] as string[],
    customerComplaint: "",
    receptionNotes: "",
    priority: "normal",
    estimatedCost: "",
    paymentMethod: "cash",
    estimatedDelivery: "",
  });

  // Step 5 state (inspection / work performed)
  const [checklist, setChecklist] = useState<Record<string, ChecklistStatus>>({});
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [repairNotes, setRepairNotes] = useState("");

  // Step 6 state (parts)
  const [partSearch, setPartSearch] = useState("");
  const [showPartSearch, setShowPartSearch] = useState(false);
  const [pendingParts, setPendingParts] = useState<PendingPart[]>([]);

  // Submission state (parts + inspection are persisted after the order is created)
  const [submitting, setSubmitting] = useState(false);
  // Once the order is created we remember it so a retry never creates a duplicate;
  // we only re-attempt the parts/inspection writes that have not yet succeeded.
  const createdOrderRef = useRef<{ id: number; orderNumber: string } | null>(null);
  const inspectionDoneRef = useRef(false);

  // Queries
  const { data: customers } = useListCustomers({ search: customerSearch, limit: 10 });
  const { data: vehicles } = useListVehicles(
    selectedCustomer ? { customerId: selectedCustomer.id, limit: 10 } : undefined,
    { query: { enabled: !!selectedCustomer, queryKey: ["listVehicles", selectedCustomer?.id] } }
  );
  const { data: mechanics } = useListStaff({ role: "mechanic" });
  const { data: partsResult } = useListParts(
    { search: partSearch, limit: 10 },
    { query: { enabled: showPartSearch && partSearch.length > 1, queryKey: getListPartsQueryKey({ search: partSearch, limit: 10 }) } }
  );

  // Mutations
  const createCustomer = useCreateCustomer();
  const createVehicle = useCreateVehicle();
  const createWorkOrder = useCreateWorkOrder();
  const addPart = useAddWorkOrderPart();
  const createInspection = useCreateInspection();

  // Inspection checklist depends on the selected vehicle type
  const vehicleType = selectedVehicle?.type ?? "sprinter";
  const checklistItems = CHECKLIST_ITEMS[vehicleType] ?? CHECKLIST_ITEMS.sprinter;

  const handleCreateCustomer = async () => {
    if (!newCustomer.fullName || !newCustomer.phone) {
      toast({ title: t("common:toast.validationError"), description: t("intake:toast.namePhoneRequired"), variant: "destructive" });
      return;
    }
    createCustomer.mutate({ data: newCustomer as any }, {
      onSuccess: (data: any) => {
        setSelectedCustomer(data);
        setShowNewCustomer(false);
        toast({ title: t("intake:toast.customerRegistered", { name: data.fullName }) });
      },
      onError: () => toast({ title: t("intake:toast.customerFailed"), variant: "destructive" }),
    });
  };

  const handleCreateVehicle = async () => {
    if (!newVehicle.plate || !newVehicle.type || !newVehicle.year) {
      toast({ title: t("common:toast.validationError"), description: t("intake:toast.vehicleRequired"), variant: "destructive" });
      return;
    }
    createVehicle.mutate({
      data: {
        ...newVehicle,
        customerId: selectedCustomer.id,
        year: Number(newVehicle.year),
        currentMileage: newVehicle.currentMileage ? Number(newVehicle.currentMileage) : undefined,
      } as any
    }, {
      onSuccess: (data: any) => {
        setSelectedVehicle(data);
        setShowNewVehicle(false);
        toast({ title: t("intake:toast.vehicleAdded", { plate: data.plate }) });
      },
      onError: () => toast({ title: t("intake:toast.vehicleFailed"), variant: "destructive" }),
    });
  };

  const handleSubmit = async () => {
    if (!selectedCustomer || !selectedVehicle) return;
    setSubmitting(true);
    try {
      // Create the order once. On a retry after a partial failure we reuse the
      // already-created order instead of creating a duplicate.
      if (!createdOrderRef.current) {
        const created = await new Promise<any>((resolve, reject) =>
          createWorkOrder.mutate({
            data: {
              vehicleId: selectedVehicle.id,
              customerId: selectedCustomer.id,
              mechanicIds: selectedMechanicIds,
              serviceTypes: order.serviceTypes,
              customerComplaint: order.customerComplaint,
              receptionNotes: order.receptionNotes,
              priority: order.priority as any,
              estimatedCost: order.estimatedCost ? Number(order.estimatedCost) : undefined,
              paymentMethod: order.paymentMethod as any,
              estimatedDelivery: order.estimatedDelivery || undefined,
            } as any
          }, { onSuccess: (d: any) => resolve(d), onError: reject })
        );
        createdOrderRef.current = { id: created.id, orderNumber: created.orderNumber };
      }

      const { id: workOrderId, orderNumber } = createdOrderRef.current;

      // Persist any parts collected during intake. Each part is removed from
      // pendingParts as soon as it succeeds, so a retry never re-adds it.
      for (const p of [...pendingParts]) {
        await new Promise<void>((resolve, reject) =>
          addPart.mutate({
            id: workOrderId,
            data: { partId: p.partId, quantity: p.quantity, unitPrice: p.unitPrice } as any,
          }, { onSuccess: () => resolve(), onError: reject })
        );
        setPendingParts((prev) => prev.filter((x) => x !== p));
      }

      // Persist the inspection / work performed, if anything was logged.
      const hasInspection =
        Object.keys(checklist).length > 0 || diagnosisNotes.trim() !== "" || repairNotes.trim() !== "";
      if (hasInspection && !inspectionDoneRef.current) {
        await new Promise<void>((resolve, reject) =>
          createInspection.mutate({
            data: {
              workOrderId,
              mechanicId: selectedMechanicIds[0] ?? user?.id ?? 0,
              checklist,
              diagnosisNotes,
              repairNotes,
              photos: [],
            } as any,
          }, { onSuccess: () => resolve(), onError: reject })
        );
        inspectionDoneRef.current = true;
      }

      queryClient.invalidateQueries({ queryKey: ["listWorkOrders"] });
      toast({ title: t("intake:toast.workOrderInitiated", { number: orderNumber }) });
      setLocation(`/admin/work-orders/${workOrderId}`);
    } catch {
      // If the order itself was created but a follow-up write failed, the order
      // is not lost: send the user to it and tell them what still needs adding.
      if (createdOrderRef.current) {
        queryClient.invalidateQueries({ queryKey: ["listWorkOrders"] });
        const { id, orderNumber } = createdOrderRef.current;
        toast({
          title: t("intake:toast.workOrderPartialFailure", { number: orderNumber }),
          variant: "destructive",
        });
        setLocation(`/admin/work-orders/${id}`);
      } else {
        toast({ title: t("intake:toast.workOrderFailed"), variant: "destructive" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleChecklistToggle = (item: string, status: ChecklistStatus) => {
    setChecklist(prev => ({ ...prev, [item]: status }));
  };

  const addPendingPart = (part: any) => {
    setPendingParts(prev => {
      const existing = prev.find(p => p.partId === part.id);
      if (existing) {
        return prev.map(p => p.partId === part.id ? { ...p, quantity: p.quantity + 1 } : p);
      }
      return [...prev, {
        partId: part.id,
        name: part.name,
        partNumber: part.partNumber,
        quantity: 1,
        unitPrice: Number(part.sellPrice),
      }];
    });
    setPartSearch("");
    setShowPartSearch(false);
    toast({ title: t("mechanic:toast.partAssigned", { name: part.name }) });
  };

  const updatePendingQty = (partId: number, quantity: number) => {
    setPendingParts(prev => prev.map(p => p.partId === partId ? { ...p, quantity: Math.max(1, quantity) } : p));
  };

  const removePendingPart = (partId: number) => {
    setPendingParts(prev => prev.filter(p => p.partId !== partId));
  };

  const toggleService = (s: string) => {
    setOrder(prev => ({
      ...prev,
      serviceTypes: prev.serviceTypes.includes(s)
        ? prev.serviceTypes.filter(x => x !== s)
        : [...prev.serviceTypes, s],
    }));
  };

  const toggleMechanic = (id: number) => {
    setSelectedMechanicIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8">
      <div className="flex items-start justify-between animate-in fade-in slide-in-from-top-4 duration-500">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-widest mb-3">
             <ClipboardList className="w-3.5 h-3.5 text-primary" />
             <span>{t("intake:header.eyebrow")}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("intake:header.title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">{t("intake:header.subtitle")}</p>
        </div>
      </div>

      {/* Modern Stepper */}
      <div className="bg-card border border-border/60 rounded-sm p-4 shadow-sm flex items-center justify-between relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '100ms' }}>
         <div className="absolute top-1/2 start-4 end-4 h-[2px] bg-muted -translate-y-1/2 z-0"></div>
         {STEPS.map((s, i) => {
            const n = i + 1;
            const Icon = s.icon;
            const done = step > n;
            const active = step === n;
            
            return (
               <div key={n} className="flex flex-col items-center relative z-10 w-24">
                  <button
                     onClick={() => done && setStep(n)}
                     disabled={!done && !active}
                     className={`w-10 h-10 rounded flex items-center justify-center border-2 transition-all ${
                        done ? "bg-primary border-primary text-primary-foreground shadow-sm cursor-pointer" :
                        active ? "bg-background border-primary text-primary ring-2 ring-primary/20 ring-offset-2 ring-offset-background shadow-sm" :
                        "bg-muted border-border/60 text-muted-foreground cursor-not-allowed"
                     }`}
                  >
                     {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </button>
                  <span className={`text-[10px] uppercase tracking-widest font-bold mt-3 text-center transition-colors ${
                     active ? "text-primary" : 
                     done ? "text-foreground" : 
                     "text-muted-foreground/50"
                  }`}>
                     {t(`intake:steps.${s.key}`)}
                  </span>
               </div>
            );
         })}
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Step 1: Customer */}
        {step === 1 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
               <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">1</span>
               {t("intake:step1.title")}
            </h2>

            {selectedCustomer ? (
              <Card className="border-primary bg-primary/5 shadow-sm rounded-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <div className="bg-background border border-primary/20 w-10 h-10 rounded flex items-center justify-center shrink-0 shadow-sm">
                        <User className="w-5 h-5 text-primary" />
                     </div>
                     <div>
                       <p className="font-bold text-lg">{selectedCustomer.fullName}</p>
                       <div className="flex items-center gap-2 mt-1">
                          <span className="font-mono text-[11px] font-bold tracking-widest bg-background border border-border/50 px-1.5 py-0.5 rounded-sm">{selectedCustomer.customerId}</span>
                          <span className="text-muted-foreground text-xs">•</span>
                          <span className="font-mono text-[11px] font-bold text-muted-foreground">{selectedCustomer.phone}</span>
                       </div>
                     </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedCustomer(null)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <X className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <div className="relative shadow-sm group">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    className="ps-9 h-12 bg-card border-border/60 focus-visible:ring-primary text-sm font-medium rounded-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                    placeholder={t("intake:step1.searchPlaceholder")}
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                    autoFocus
                  />
                </div>
                
                {customerSearch && (
                  <Card className="overflow-hidden border-border/60 shadow-md absolute z-20 w-full max-w-2xl rounded-sm">
                    <div className="divide-y divide-border/40 max-h-[300px] overflow-auto">
                      {customers?.map(c => (
                        <button
                          key={c.id}
                          className="w-full text-start px-4 py-3 hover:bg-muted/50 transition-colors flex items-center justify-between group"
                          onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                        >
                           <div className="flex flex-col">
                              <span className="font-bold text-sm group-hover:text-primary transition-colors">{c.fullName}</span>
                              <div className="flex items-center gap-2 mt-1.5">
                                 <span className="text-[9px] uppercase tracking-widest font-bold px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded-sm">
                                    {t(`intake:customerType.${c.customerType}`)}
                                 </span>
                                 <span className="text-[11px] font-bold text-muted-foreground font-mono">{c.phone}</span>
                              </div>
                           </div>
                           <span className="font-mono text-[11px] font-bold text-muted-foreground group-hover:text-foreground transition-colors">{c.customerId}</span>
                        </button>
                      ))}
                      {customers?.length === 0 && (
                        <div className="px-4 py-8 text-center flex flex-col items-center">
                           <User className="w-8 h-8 text-muted-foreground/30 mb-2" />
                           <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("intake:step1.noResults")}</p>
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            )}

            {!selectedCustomer && (
              <div className="pt-4 border-t border-border/40">
                <Button
                  variant="outline"
                  className="w-full font-bold uppercase tracking-widest text-[11px] shadow-sm rounded-sm h-11 border-dashed hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-colors"
                  onClick={() => setShowNewCustomer(!showNewCustomer)}
                >
                  <Plus className="w-4 h-4 me-2" />
                  {t("intake:step1.registerNew")}
                </Button>
                
                {showNewCustomer && (
                  <Card className="mt-4 shadow-sm border-border/60 animate-in fade-in zoom-in-95 duration-200 rounded-sm bg-muted/10">
                    <CardContent className="p-5 space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.fullName")}</label>
                          <Input value={newCustomer.fullName} onChange={e => setNewCustomer(p => ({ ...p, fullName: e.target.value }))} className="h-10 font-medium rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.phone")}</label>
                          <Input value={newCustomer.phone} onChange={e => setNewCustomer(p => ({ ...p, phone: e.target.value }))} className="h-10 font-mono font-bold rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.city")}</label>
                          <Input value={newCustomer.city} onChange={e => setNewCustomer(p => ({ ...p, city: e.target.value }))} className="h-10 font-medium rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.accountType")}</label>
                          <select
                            className="w-full h-10 rounded-sm border border-border/60 px-3 text-sm font-bold uppercase tracking-wider bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary"
                            value={newCustomer.customerType}
                            onChange={e => setNewCustomer(p => ({ ...p, customerType: e.target.value }))}
                          >
                            <option value="individual">{t("intake:customerType.individual")}</option>
                            <option value="company">{t("intake:customerType.company")}</option>
                          </select>
                        </div>
                        {newCustomer.customerType === 'company' && (
                           <>
                             <div className="sm:col-span-2">
                               <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.companyName")}</label>
                               <Input value={newCustomer.companyName} onChange={e => setNewCustomer(p => ({ ...p, companyName: e.target.value }))} className="h-10 font-medium rounded-sm bg-background border-border/60" />
                             </div>
                             <div className="sm:col-span-2">
                               <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step1.form.taxNumber")}</label>
                               <Input value={newCustomer.taxNumber} onChange={e => setNewCustomer(p => ({ ...p, taxNumber: e.target.value }))} className="h-10 font-mono font-bold rounded-sm bg-background border-border/60" />
                             </div>
                           </>
                        )}
                      </div>
                      <Button className="w-full font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-sm" onClick={handleCreateCustomer} disabled={createCustomer.isPending}>
                        {createCustomer.isPending ? t("intake:step1.registering") : t("intake:step1.saveProfile")}
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            <div className="flex justify-end pt-6 border-t border-border/40">
              <Button onClick={() => setStep(2)} disabled={!selectedCustomer} className="font-bold uppercase tracking-widest text-[11px] w-full sm:w-auto h-11 rounded-sm shadow-sm">
                {t("intake:continue")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Vehicle */}
        {step === 2 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <div className="flex items-center justify-between">
               <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
                 <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">2</span>
                 {t("intake:step2.title")}
               </h2>
               <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-widest py-1 px-2.5 border-primary/30 text-primary bg-primary/5 rounded-sm">
                 {selectedCustomer?.fullName}
               </Badge>
            </div>

            {selectedVehicle ? (
              <Card className="border-primary bg-primary/5 shadow-sm rounded-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <div className="bg-background border border-primary/20 w-10 h-10 rounded flex items-center justify-center shrink-0 shadow-sm">
                        <Car className="w-5 h-5 text-primary" />
                     </div>
                     <div>
                       <div className="flex items-center gap-2">
                          <p className="font-bold font-mono text-lg">{selectedVehicle.plate}</p>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 uppercase font-bold tracking-widest bg-background rounded-sm">{selectedVehicle.vehicleId}</Badge>
                       </div>
                       <p className="text-sm font-medium text-muted-foreground capitalize mt-1">
                          {selectedVehicle.type} {selectedVehicle.subModel} <span className="font-mono text-[11px] font-bold text-muted-foreground/70 ms-1">({selectedVehicle.year})</span>
                       </p>
                     </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedVehicle(null)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <X className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3">
                {vehicles?.map((v: any) => (
                  <Card 
                    key={v.id}
                    className="cursor-pointer hover:border-primary/50 hover:bg-primary/5 hover:shadow-md transition-all group rounded-sm"
                    onClick={() => setSelectedVehicle(v)}
                  >
                     <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex flex-col">
                           <span className="font-bold font-mono text-lg group-hover:text-primary transition-colors">{v.plate}</span>
                           <span className="text-sm font-medium capitalize text-muted-foreground mt-0.5">{v.type} {v.subModel} · {v.year}</span>
                        </div>
                        <div className="text-end flex flex-col items-end">
                           <Badge variant="secondary" className="text-[9px] px-1.5 py-0 uppercase font-bold tracking-widest mb-1.5 rounded-sm">{v.vehicleId}</Badge>
                           <span className="font-mono text-[11px] font-bold text-muted-foreground">{v.currentMileage?.toLocaleString() ?? "—"} {t("intake:step2.mileageUnit")}</span>
                        </div>
                     </CardContent>
                  </Card>
                ))}
                {vehicles?.length === 0 && (
                  <div className="text-center p-8 border border-dashed border-border/60 rounded-sm bg-muted/10">
                     <Car className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                     <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("intake:step2.noVehicles")}</p>
                  </div>
                )}
              </div>
            )}

            {!selectedVehicle && (
              <div className="pt-2">
                <Button
                  variant="outline"
                  className="w-full font-bold uppercase tracking-widest text-[11px] shadow-sm rounded-sm h-11 border-dashed hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-colors"
                  onClick={() => setShowNewVehicle(!showNewVehicle)}
                >
                  <Plus className="w-4 h-4 me-2" />
                  {t("intake:step2.registerNew")}
                </Button>
                
                {showNewVehicle && (
                  <Card className="mt-4 shadow-sm border-border/60 animate-in fade-in zoom-in-95 duration-200 rounded-sm bg-muted/10">
                    <CardContent className="p-5 space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.type")}</label>
                          <select className="w-full h-10 rounded-sm border border-border/60 px-3 text-sm font-bold uppercase tracking-wider bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary" value={newVehicle.type} onChange={e => setNewVehicle(p => ({ ...p, type: e.target.value }))}>
                            <option value="vito">Vito</option>
                            <option value="sprinter">Sprinter</option>
                            <option value="atego">Atego</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.subModel")}</label>
                          <Input placeholder={t("intake:step2.form.subModelPlaceholder")} value={newVehicle.subModel} onChange={e => setNewVehicle(p => ({ ...p, subModel: e.target.value }))} className="h-10 font-bold uppercase placeholder:normal-case rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.year")}</label>
                          <Input type="number" value={newVehicle.year} onChange={e => setNewVehicle(p => ({ ...p, year: parseInt(e.target.value) }))} className="h-10 font-mono font-bold rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.plate")}</label>
                          <Input placeholder={t("intake:step2.form.platePlaceholder")} value={newVehicle.plate} onChange={e => setNewVehicle(p => ({ ...p, plate: e.target.value }))} className="h-10 font-mono font-bold uppercase placeholder:normal-case rounded-sm bg-background border-border/60" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.vin")}</label>
                          <Input value={newVehicle.vin} onChange={e => setNewVehicle(p => ({ ...p, vin: e.target.value }))} className="h-10 font-mono font-bold uppercase rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.mileage")}</label>
                          <Input type="number" value={newVehicle.currentMileage} onChange={e => setNewVehicle(p => ({ ...p, currentMileage: e.target.value }))} className="h-10 font-mono font-bold rounded-sm bg-background border-border/60" />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("intake:step2.form.transmission")}</label>
                          <select className="w-full h-10 rounded-sm border border-border/60 px-3 text-sm font-bold uppercase tracking-wider bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary" value={newVehicle.gearboxType} onChange={e => setNewVehicle(p => ({ ...p, gearboxType: e.target.value }))}>
                            <option value="manual">{t("intake:step2.form.manual")}</option>
                            <option value="automatic">{t("intake:step2.form.automatic")}</option>
                          </select>
                        </div>
                      </div>
                      <Button className="w-full font-bold uppercase tracking-widest text-[11px] h-11 mt-4 rounded-sm shadow-sm" onClick={handleCreateVehicle} disabled={createVehicle.isPending}>
                        {createVehicle.isPending ? t("intake:step2.registering") : t("intake:step2.addToFleet")}
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            <div className="flex justify-between pt-6 border-t border-border/40">
              <Button variant="outline" onClick={() => setStep(1)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm">{t("intake:back")}</Button>
              <Button onClick={() => setStep(3)} disabled={!selectedVehicle} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-sm">
                {t("intake:continue")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Mechanic */}
        {step === 3 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
                 <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">3</span>
                 {t("intake:step3.title")}
              </h2>
              <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-widest font-mono py-1 px-2.5 rounded-sm">{selectedMechanicIds.length} {t("intake:step3.selected")}</Badge>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mechanics?.filter((m: any) => m.role === "mechanic").map((m: any) => {
                const selected = selectedMechanicIds.includes(m.id);
                return (
                  <Card
                    key={m.id}
                    onClick={() => toggleMechanic(m.id)}
                    className={`cursor-pointer transition-all rounded-sm border-2 ${selected ? "border-primary bg-primary/5 shadow-md scale-[1.02]" : "border-transparent ring-1 ring-border/60 hover:ring-primary/40 hover:bg-muted/30"}`}
                  >
                     <CardContent className="p-4 flex flex-col justify-between h-full">
                        <div className="flex items-start justify-between mb-4">
                           <div className="flex flex-col">
                              <span className="font-bold text-[15px] leading-tight">{m.fullName}</span>
                              <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mt-1">
                                 {m.specialization ? m.specialization.replace('_', ' ') : t("intake:step3.generalist")}
                              </span>
                           </div>
                           <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center border transition-colors shrink-0 ms-2 ${selected ? 'bg-primary border-primary text-primary-foreground shadow-sm' : 'border-border bg-background'}`}>
                              {selected && <Check className="w-3.5 h-3.5" />}
                           </div>
                        </div>
                        <div className="flex items-center justify-between mt-auto pt-3 border-t border-border/40">
                           <Badge variant="outline" className={`text-[9px] px-1.5 py-0 uppercase tracking-widest font-bold border rounded-sm ${AVAILABILITY_COLORS[m.availability] ?? "bg-zinc-100"}`}>
                             {t(`intake:availability.${m.availability}`)}
                           </Badge>
                           <span className="font-mono text-[10px] font-bold text-muted-foreground bg-background px-1.5 py-0.5 rounded-sm border border-border/50 shadow-sm">{m.activeOrderCount || 0} {t("intake:step3.active")}</span>
                        </div>
                     </CardContent>
                  </Card>
                );
              })}
              {(!mechanics || mechanics.filter((m: any) => m.role === "mechanic").length === 0) && (
                <div className="col-span-2 text-center p-8 border border-dashed border-border/60 rounded-sm bg-muted/10">
                   <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                   <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("intake:step3.noOperators")}</p>
                </div>
              )}
            </div>
            
            <div className="flex justify-between pt-6 border-t border-border/40">
              <Button variant="outline" onClick={() => setStep(2)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm">{t("intake:back")}</Button>
              <Button onClick={() => setStep(4)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-sm">
                {t("intake:continue")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Work Order Details */}
        {step === 4 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
               <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">4</span>
               {t("intake:step4.title")}
            </h2>

            {/* Context summary */}
            <div className="flex flex-col sm:flex-row gap-3 bg-muted/30 p-3 rounded-sm border border-border/60">
               <div className="flex-1 bg-background px-3 py-2.5 rounded-sm border border-border/60 shadow-sm flex items-center gap-3">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="font-bold text-sm truncate">{selectedCustomer?.fullName}</span>
               </div>
               <div className="flex-1 bg-background px-3 py-2.5 rounded-sm border border-border/60 shadow-sm flex items-center gap-3">
                  <Car className="w-4 h-4 text-muted-foreground" />
                  <span className="font-bold font-mono text-sm tracking-wider">{selectedVehicle?.plate}</span>
               </div>
               <div className="flex-1 bg-background px-3 py-2.5 rounded-sm border border-border/60 shadow-sm flex items-center gap-3">
                  <Wrench className="w-4 h-4 text-muted-foreground" />
                  <span className="font-bold text-[11px] uppercase tracking-widest">{selectedMechanicIds.length} {t("intake:step4.assigned")}</span>
               </div>
            </div>

            <Card className="shadow-sm border-border/60 rounded-sm">
               <CardContent className="p-6 space-y-6">
                 {/* Service selection */}
                 <div>
                   <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-3">{t("intake:step4.requiredServices")}</label>
                   <div className="flex flex-wrap gap-2">
                     {SERVICE_TYPES.map(s => {
                        const isSelected = order.serviceTypes.includes(s);
                        return (
                           <button
                             key={s}
                             onClick={() => toggleService(s)}
                             className={`px-3 py-2 rounded-sm text-[10px] font-bold uppercase tracking-widest border transition-all ${
                               isSelected
                                 ? "bg-primary text-primary-foreground border-primary shadow-sm"
                                 : "bg-background border-border/60 text-foreground hover:border-primary/50 hover:bg-primary/5"
                             }`}
                           >
                             {t(`intake:serviceTypes.${s}`)}
                           </button>
                        );
                     })}
                   </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                     <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("intake:step4.clientIssue")}</label>
                     <textarea
                       className="w-full min-h-[140px] rounded-sm border border-border/60 p-4 text-sm font-medium bg-background resize-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary focus-visible:outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                       placeholder={t("intake:step4.clientIssuePlaceholder")}
                       value={order.customerComplaint}
                       onChange={e => setOrder(p => ({ ...p, customerComplaint: e.target.value }))}
                     />
                   </div>
                   <div>
                     <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("intake:step4.internalNotes")}</label>
                     <textarea
                       className="w-full min-h-[140px] rounded-sm border border-border/60 p-4 text-sm font-medium bg-background resize-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary focus-visible:outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                       placeholder={t("intake:step4.internalNotesPlaceholder")}
                       value={order.receptionNotes}
                       onChange={e => setOrder(p => ({ ...p, receptionNotes: e.target.value }))}
                     />
                   </div>
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-border/40">
                   <div>
                     <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("intake:step4.priorityLevel")}</label>
                     <select
                       className="w-full h-11 rounded-sm border border-border/60 px-3 text-[11px] font-bold tracking-widest uppercase bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary"
                       value={order.priority}
                       onChange={e => setOrder(p => ({ ...p, priority: e.target.value }))}
                     >
                       <option value="normal">{t("intake:step4.normalPriority")}</option>
                       <option value="urgent">{t("intake:step4.urgent")}</option>
                       <option value="vip">{t("intake:step4.vipStatus")}</option>
                     </select>
                   </div>
                   <div>
                     <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("intake:step4.costEstimate")}</label>
                     <Input
                       type="number"
                       className="h-11 font-mono font-bold bg-background border-border/60 rounded-sm"
                       placeholder={t("intake:step4.costPlaceholder")}
                       value={order.estimatedCost}
                       onChange={e => setOrder(p => ({ ...p, estimatedCost: e.target.value }))}
                     />
                   </div>
                   <div>
                     <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("intake:step4.projectedCompletion")}</label>
                     <Input
                       type="datetime-local"
                       className="h-11 text-[11px] font-bold uppercase tracking-widest bg-background border-border/60 rounded-sm"
                       value={order.estimatedDelivery}
                       onChange={e => setOrder(p => ({ ...p, estimatedDelivery: e.target.value }))}
                     />
                   </div>
                 </div>
               </CardContent>
            </Card>

            <div className="flex justify-between pt-6 border-t border-border/40">
              <Button variant="outline" onClick={() => setStep(3)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm">{t("intake:back")}</Button>
              <Button
                onClick={() => setStep(5)}
                disabled={order.serviceTypes.length === 0}
                className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-sm"
              >
                {t("intake:continue")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 5: Inspection & Work Performed */}
        {step === 5 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
                 <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">5</span>
                 {t("intake:step5.title")}
              </h2>
              <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-widest py-1 px-2.5 border-primary/30 text-primary bg-primary/5 rounded-sm capitalize">
                {vehicleType}
              </Badge>
            </div>

            <p className="text-xs font-medium text-muted-foreground -mt-2">{t("intake:step5.optionalHint")}</p>

            {/* Technical notes */}
            <Card className="shadow-sm border-border/60 rounded-sm overflow-hidden">
              <div className="bg-muted/30 px-5 py-3 border-b border-border/60 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("mechanic:detail.technicalNotes")}</span>
              </div>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("mechanic:detail.diagnostics")}</label>
                  <textarea
                    className="w-full min-h-[120px] rounded-sm border border-border/60 p-4 text-sm font-medium bg-background resize-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary focus-visible:outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                    placeholder={t("mechanic:detail.diagnosticsPlaceholder")}
                    value={diagnosisNotes}
                    onChange={e => setDiagnosisNotes(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">{t("mechanic:detail.repairExecution")}</label>
                  <textarea
                    className="w-full min-h-[120px] rounded-sm border border-border/60 p-4 text-sm font-medium bg-background resize-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary focus-visible:outline-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                    placeholder={t("mechanic:detail.repairPlaceholder")}
                    value={repairNotes}
                    onChange={e => setRepairNotes(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Multipoint inspection */}
            <Card className="shadow-sm border-border/60 rounded-sm overflow-hidden">
              <div className="bg-muted/30 px-5 py-3 border-b border-border/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-primary" />
                  <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("mechanic:inspection.title")}</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-muted-foreground bg-background px-2 py-0.5 rounded-sm border border-border/50">
                  {t("mechanic:inspection.checked", { done: Object.keys(checklist).length, total: checklistItems.length })}
                </span>
              </div>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {checklistItems.map(item => {
                    const status = checklist[item];
                    return (
                      <div key={item} className={`flex items-center justify-between gap-3 px-5 py-3 transition-colors ${
                        status === "ok" ? "bg-emerald-50/40 dark:bg-emerald-950/20" :
                        status === "attention" ? "bg-amber-50/40 dark:bg-amber-950/20" :
                        status === "repair" ? "bg-red-50/40 dark:bg-red-950/20" :
                        "hover:bg-muted/30"
                      }`}>
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                          {t(`mechanic:checklist.${item}`, item.replace(/_/g, " "))}
                        </span>
                        <div className="flex gap-1.5 bg-background p-1.5 rounded-md border border-border shadow-sm shrink-0">
                          {STATUS_BUTTONS.map(btn => {
                            const isActive = status === btn.value;
                            return (
                              <button
                                key={btn.value}
                                onClick={() => handleChecklistToggle(item, btn.value)}
                                className={`text-[9px] px-3 py-1.5 rounded font-extrabold uppercase tracking-widest border border-transparent transition-all ${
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
              </CardContent>
            </Card>

            <div className="flex justify-between pt-6 border-t border-border/40">
              <Button variant="outline" onClick={() => setStep(4)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm">{t("intake:back")}</Button>
              <Button onClick={() => setStep(6)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-sm">
                {t("intake:continue")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 6: Parts */}
        {step === 6 && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2 uppercase">
                 <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-sm text-sm">6</span>
                 {t("intake:step6.title")}
              </h2>
              <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-widest font-mono py-1 px-2.5 rounded-sm">
                {pendingParts.length} {t("intake:step6.added")}
              </Badge>
            </div>

            <p className="text-xs font-medium text-muted-foreground -mt-2">{t("intake:step6.optionalHint")}</p>

            <Card className="shadow-sm border-border/60 rounded-sm overflow-hidden">
              <div className="bg-muted/30 px-5 py-3 border-b border-border/60 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" />
                  <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{t("mechanic:parts.title")}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className={`h-8 text-[10px] font-extrabold tracking-widest px-4 uppercase shadow-sm transition-colors ${showPartSearch ? 'bg-primary text-primary-foreground border-primary hover:bg-primary/90' : 'hover:bg-muted'}`}
                  onClick={() => setShowPartSearch(!showPartSearch)}
                >
                  <Plus className={`w-3.5 h-3.5 me-1.5 transition-transform ${showPartSearch ? 'rotate-45' : ''}`} />
                  {t("mechanic:parts.requisition")}
                </Button>
              </div>
              <CardContent className="p-0">
                {showPartSearch && (
                  <div className="p-5 bg-muted/20 border-b border-border animate-in slide-in-from-top-2 duration-300">
                    <div className="relative shadow-sm">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        className="ps-9 h-11 bg-background border-border/60 font-mono text-sm uppercase placeholder:normal-case rounded-sm"
                        placeholder={t("mechanic:parts.searchPlaceholder")}
                        value={partSearch}
                        onChange={e => setPartSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                    {partSearch.length > 1 && (
                      <div className="mt-3 border border-border/80 rounded-sm overflow-hidden bg-card shadow-lg">
                        {partsResult && partsResult.length > 0 ? (
                          partsResult.slice(0, 5).map((part: any) => (
                            <div
                              key={part.id}
                              className="w-full flex items-center justify-between p-4 hover:bg-muted/50 border-b border-border/50 last:border-0 transition-colors"
                            >
                              <div className="flex flex-col">
                                <span className="font-extrabold text-sm text-foreground uppercase">{part.name}</span>
                                <div className="flex items-center gap-3 mt-1.5">
                                  <span className="text-[10px] font-mono tracking-widest text-foreground font-bold bg-muted px-2 py-0.5 rounded-sm border border-border/50">{part.partNumber}</span>
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground">{part.brand}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-5">
                                <span className={`font-mono font-bold text-xs ${part.quantityInStock <= 0 ? 'text-destructive' : part.isLowStock ? 'text-amber-500' : 'text-emerald-500'}`}>
                                  {t("mechanic:parts.inStock", { count: part.quantityInStock })}
                                </span>
                                <Button
                                  size="sm"
                                  onClick={() => addPendingPart(part)}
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
                            {t("mechanic:parts.noMatching")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {pendingParts.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/30">
                        <th className="text-start p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">{t("mechanic:parts.componentRef")}</th>
                        <th className="text-center p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">{t("mechanic:parts.qty")}</th>
                        <th className="text-end p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">{t("intake:step6.lineTotal")}</th>
                        <th className="w-12 p-4"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {pendingParts.map(p => (
                        <tr key={p.partId} className="hover:bg-muted/20 transition-colors">
                          <td className="p-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-sm text-foreground uppercase">{p.name}</span>
                              <span className="text-[10px] font-mono text-muted-foreground tracking-widest mt-1 font-bold">{p.partNumber}</span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <Input
                              type="number"
                              min={1}
                              value={p.quantity}
                              onChange={e => updatePendingQty(p.partId, parseInt(e.target.value) || 1)}
                              className="h-9 w-20 mx-auto text-center font-mono font-bold rounded-sm bg-background border-border/60"
                            />
                          </td>
                          <td className="p-4 text-end font-mono font-bold text-sm">
                            {`${t("common:currency")} ${sarToJod(p.unitPrice * p.quantity).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`}
                          </td>
                          <td className="p-4 text-end">
                            <Button variant="ghost" size="icon" onClick={() => removePendingPart(p.partId)} className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                              <X className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-muted/20 border-t border-border/60">
                        <td colSpan={2} className="p-4 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">{t("intake:step6.partsTotal")}</td>
                        <td className="p-4 text-end font-mono font-extrabold text-sm text-foreground">
                          {`${t("common:currency")} ${sarToJod(pendingParts.reduce((sum, p) => sum + p.unitPrice * p.quantity, 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                ) : (
                  <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-card">
                    <Package className="w-10 h-10 mb-4 opacity-20" />
                    <span className="text-sm font-bold uppercase tracking-widest">{t("mechanic:parts.noParts")}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between pt-6 border-t border-border/40">
              <Button variant="outline" onClick={() => setStep(5)} className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm">{t("intake:back")}</Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting || order.serviceTypes.length === 0}
                className="font-bold uppercase tracking-widest text-[11px] h-11 rounded-sm shadow-md"
              >
                {submitting ? t("intake:step4.initializing") : t("intake:step4.generate")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
