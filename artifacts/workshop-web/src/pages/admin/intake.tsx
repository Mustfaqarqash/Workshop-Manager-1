import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCustomers,
  useCreateCustomer,
  useListVehicles,
  useCreateVehicle,
  useListStaff,
  useCreateWorkOrder,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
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
} from "lucide-react";

const STEPS = [
  { label: "Customer", icon: User },
  { label: "Vehicle", icon: Car },
  { label: "Mechanic", icon: Users },
  { label: "Work Order", icon: ClipboardList },
];

const SERVICE_TYPES = [
  "oil_change", "engine_service", "electrical", "ecu_programming",
  "brake_service", "suspension", "transmission", "turbo_service",
  "egr_service", "dpf_clean", "ac_service", "tires", "body_repair", "other",
];

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-100 text-emerald-700",
  busy: "bg-amber-100 text-amber-700",
  on_leave: "bg-red-100 text-red-700",
};

export default function Intake() {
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

  // Queries
  const { data: customers } = useListCustomers({ search: customerSearch, limit: 20 });
  const { data: vehicles } = useListVehicles(
    selectedCustomer ? { customerId: selectedCustomer.id, limit: 20 } : undefined,
    { query: { enabled: !!selectedCustomer } }
  );
  const { data: mechanics } = useListStaff({ role: "mechanic", limit: 50 });

  // Mutations
  const createCustomer = useCreateCustomer();
  const createVehicle = useCreateVehicle();
  const createWorkOrder = useCreateWorkOrder();

  const handleCreateCustomer = async () => {
    if (!newCustomer.fullName || !newCustomer.phone) {
      toast({ title: "Full name and phone are required", variant: "destructive" });
      return;
    }
    createCustomer.mutate({ data: newCustomer as any }, {
      onSuccess: (data: any) => {
        setSelectedCustomer(data);
        setShowNewCustomer(false);
        toast({ title: `Customer ${data.fullName} created` });
      },
      onError: () => toast({ title: "Failed to create customer", variant: "destructive" }),
    });
  };

  const handleCreateVehicle = async () => {
    if (!newVehicle.plate || !newVehicle.type || !newVehicle.year) {
      toast({ title: "Type, year and plate are required", variant: "destructive" });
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
        toast({ title: `Vehicle ${data.plate} added` });
      },
      onError: () => toast({ title: "Failed to add vehicle", variant: "destructive" }),
    });
  };

  const handleSubmit = () => {
    if (!selectedCustomer || !selectedVehicle) return;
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
    }, {
      onSuccess: (data: any) => {
        queryClient.invalidateQueries({ queryKey: ["listWorkOrders"] });
        toast({ title: `Work order ${data.orderNumber} created` });
        setLocation(`/admin/work-orders/${data.id}`);
      },
      onError: () => toast({ title: "Failed to create work order", variant: "destructive" }),
    });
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
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">New Work Order</h1>
        <p className="text-muted-foreground mt-1">Vehicle intake wizard</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const Icon = s.icon;
          const done = step > n;
          const active = step === n;
          return (
            <div key={n} className="flex items-center gap-2 flex-1 last:flex-none">
              <button
                onClick={() => done && setStep(n)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  active ? "bg-primary text-primary-foreground" :
                  done ? "bg-primary/10 text-primary cursor-pointer" :
                  "bg-muted text-muted-foreground"
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Step 1: Customer */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Select or create customer</h2>

          {selectedCustomer ? (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="pt-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{selectedCustomer.fullName}</p>
                  <p className="text-sm text-muted-foreground">{selectedCustomer.phone} · {selectedCustomer.customerId}</p>
                </div>
                <div className="flex gap-2">
                  <Check className="w-5 h-5 text-primary" />
                  <button onClick={() => setSelectedCustomer(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search by name or phone..."
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                />
              </div>
              {customerSearch && (
                <div className="border rounded-md overflow-hidden">
                  {customers?.slice(0, 6).map(c => (
                    <button
                      key={c.id}
                      className="w-full text-left px-4 py-3 hover:bg-muted/50 border-b last:border-0 transition-colors"
                      onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                    >
                      <p className="font-medium text-sm">{c.fullName}</p>
                      <p className="text-xs text-muted-foreground">{c.phone} · {c.customerId}</p>
                    </button>
                  ))}
                  {customers?.length === 0 && (
                    <p className="px-4 py-3 text-sm text-muted-foreground">No customers found</p>
                  )}
                </div>
              )}
            </>
          )}

          {!selectedCustomer && (
            <div>
              <button
                className="flex items-center gap-2 text-sm text-primary hover:underline"
                onClick={() => setShowNewCustomer(!showNewCustomer)}
              >
                <Plus className="w-4 h-4" />
                Add new customer
              </button>
              {showNewCustomer && (
                <Card className="mt-3">
                  <CardContent className="pt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground">Full Name *</label>
                        <Input value={newCustomer.fullName} onChange={e => setNewCustomer(p => ({ ...p, fullName: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Phone *</label>
                        <Input value={newCustomer.phone} onChange={e => setNewCustomer(p => ({ ...p, phone: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">City</label>
                        <Input value={newCustomer.city} onChange={e => setNewCustomer(p => ({ ...p, city: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Type</label>
                        <select
                          className="w-full h-9 rounded-md border px-3 text-sm bg-background"
                          value={newCustomer.customerType}
                          onChange={e => setNewCustomer(p => ({ ...p, customerType: e.target.value }))}
                        >
                          <option value="individual">Individual</option>
                          <option value="company">Company</option>
                        </select>
                      </div>
                    </div>
                    <Button size="sm" onClick={handleCreateCustomer} disabled={createCustomer.isPending}>
                      {createCustomer.isPending ? "Creating..." : "Create Customer"}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={() => setStep(2)} disabled={!selectedCustomer}>
              Continue <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Vehicle */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Select or add vehicle for {selectedCustomer?.fullName}</h2>

          {selectedVehicle ? (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="pt-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{selectedVehicle.plate} — {selectedVehicle.vehicleId}</p>
                  <p className="text-sm text-muted-foreground capitalize">{selectedVehicle.type} {selectedVehicle.subModel} · {selectedVehicle.year}</p>
                </div>
                <div className="flex gap-2">
                  <Check className="w-5 h-5 text-primary" />
                  <button onClick={() => setSelectedVehicle(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {vehicles?.map((v: any) => (
                <button
                  key={v.id}
                  className="w-full text-left border rounded-md px-4 py-3 hover:bg-muted/50 hover:border-primary/30 transition-colors"
                  onClick={() => setSelectedVehicle(v)}
                >
                  <p className="font-medium text-sm">{v.plate} — {v.vehicleId}</p>
                  <p className="text-xs text-muted-foreground capitalize">{v.type} {v.subModel} · {v.year} · {v.currentMileage?.toLocaleString() ?? "?"} km</p>
                </button>
              ))}
              {vehicles?.length === 0 && (
                <p className="text-sm text-muted-foreground py-2">No vehicles registered for this customer.</p>
              )}
            </div>
          )}

          {!selectedVehicle && (
            <div>
              <button
                className="flex items-center gap-2 text-sm text-primary hover:underline"
                onClick={() => setShowNewVehicle(!showNewVehicle)}
              >
                <Plus className="w-4 h-4" />
                Add new vehicle
              </button>
              {showNewVehicle && (
                <Card className="mt-3">
                  <CardContent className="pt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground">Type *</label>
                        <select className="w-full h-9 rounded-md border px-3 text-sm bg-background" value={newVehicle.type} onChange={e => setNewVehicle(p => ({ ...p, type: e.target.value }))}>
                          <option value="vito">Vito</option>
                          <option value="sprinter">Sprinter</option>
                          <option value="atego">Atego</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Sub-Model</label>
                        <Input placeholder="e.g. Sprinter 316 CDI" value={newVehicle.subModel} onChange={e => setNewVehicle(p => ({ ...p, subModel: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Year *</label>
                        <Input type="number" value={newVehicle.year} onChange={e => setNewVehicle(p => ({ ...p, year: parseInt(e.target.value) }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Plate *</label>
                        <Input placeholder="e.g. ABC-1234" value={newVehicle.plate} onChange={e => setNewVehicle(p => ({ ...p, plate: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">VIN</label>
                        <Input value={newVehicle.vin} onChange={e => setNewVehicle(p => ({ ...p, vin: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Color</label>
                        <Input value={newVehicle.color} onChange={e => setNewVehicle(p => ({ ...p, color: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Current Mileage (km)</label>
                        <Input type="number" value={newVehicle.currentMileage} onChange={e => setNewVehicle(p => ({ ...p, currentMileage: e.target.value }))} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Gearbox</label>
                        <select className="w-full h-9 rounded-md border px-3 text-sm bg-background" value={newVehicle.gearboxType} onChange={e => setNewVehicle(p => ({ ...p, gearboxType: e.target.value }))}>
                          <option value="manual">Manual</option>
                          <option value="automatic">Automatic</option>
                        </select>
                      </div>
                    </div>
                    <Button size="sm" onClick={handleCreateVehicle} disabled={createVehicle.isPending}>
                      {createVehicle.isPending ? "Adding..." : "Add Vehicle"}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
            <Button onClick={() => setStep(3)} disabled={!selectedVehicle}>
              Continue <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Mechanic */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Assign mechanics</h2>
            <span className="text-sm text-muted-foreground">{selectedMechanicIds.length} selected</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mechanics?.filter((m: any) => m.role === "mechanic").map((m: any) => {
              const selected = selectedMechanicIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => toggleMechanic(m.id)}
                  className={`text-left border rounded-md px-4 py-3 transition-colors ${selected ? "border-primary bg-primary/5" : "hover:bg-muted/50 hover:border-muted-foreground/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">{m.fullName}</p>
                    {selected && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {m.specialization && (
                      <Badge variant="outline" className="text-[10px] capitalize">{m.specialization.replace(/_/g, " ")}</Badge>
                    )}
                    <Badge variant="outline" className={`text-[10px] capitalize ${AVAILABILITY_COLORS[m.availability] ?? ""}`}>
                      {m.availability}
                    </Badge>
                    {m.activeOrderCount > 0 && (
                      <Badge variant="outline" className="text-[10px]">{m.activeOrderCount} active</Badge>
                    )}
                  </div>
                </button>
              );
            })}
            {(!mechanics || mechanics.filter((m: any) => m.role === "mechanic").length === 0) && (
              <p className="text-sm text-muted-foreground col-span-2">No mechanics available</p>
            )}
          </div>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
            <Button onClick={() => setStep(4)}>
              Continue <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Work Order Details */}
      {step === 4 && (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold">Work order details</h2>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-muted/40">
              <CardContent className="pt-3 pb-3">
                <p className="text-xs text-muted-foreground">Customer</p>
                <p className="font-medium text-sm">{selectedCustomer?.fullName}</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/40">
              <CardContent className="pt-3 pb-3">
                <p className="text-xs text-muted-foreground">Vehicle</p>
                <p className="font-medium text-sm">{selectedVehicle?.plate} · {selectedVehicle?.type}</p>
              </CardContent>
            </Card>
          </div>

          {/* Service types */}
          <div>
            <label className="text-sm font-medium">Service Types</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {SERVICE_TYPES.map(s => (
                <button
                  key={s}
                  onClick={() => toggleService(s)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    order.serviceTypes.includes(s)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {s.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Customer Complaint</label>
              <textarea
                className="mt-1 w-full min-h-[80px] rounded-md border px-3 py-2 text-sm bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="What is the customer reporting?"
                value={order.customerComplaint}
                onChange={e => setOrder(p => ({ ...p, customerComplaint: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Reception Notes</label>
              <textarea
                className="mt-1 w-full min-h-[60px] rounded-md border px-3 py-2 text-sm bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Internal notes for the workshop team"
                value={order.receptionNotes}
                onChange={e => setOrder(p => ({ ...p, receptionNotes: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Priority</label>
              <div className="flex gap-2 mt-1">
                {["normal", "urgent", "vip"].map(p => (
                  <button
                    key={p}
                    onClick={() => setOrder(prev => ({ ...prev, priority: p }))}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium border capitalize transition-colors ${
                      order.priority === p
                        ? p === "normal" ? "bg-gray-700 text-white border-gray-700"
                          : p === "urgent" ? "bg-orange-500 text-white border-orange-500"
                          : "bg-purple-600 text-white border-purple-600"
                        : "border-border text-muted-foreground hover:bg-muted/50"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Payment Method</label>
              <select
                className="mt-1 w-full h-9 rounded-md border px-3 text-sm bg-background"
                value={order.paymentMethod}
                onChange={e => setOrder(p => ({ ...p, paymentMethod: e.target.value }))}
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="credit">Credit</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Estimated Cost (SAR)</label>
              <Input
                type="number"
                placeholder="0"
                className="mt-1"
                value={order.estimatedCost}
                onChange={e => setOrder(p => ({ ...p, estimatedCost: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Est. Delivery Date</label>
              <Input
                type="date"
                className="mt-1"
                value={order.estimatedDelivery}
                onChange={e => setOrder(p => ({ ...p, estimatedDelivery: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
            <Button onClick={handleSubmit} disabled={createWorkOrder.isPending}>
              {createWorkOrder.isPending ? "Creating..." : "Create Work Order"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
