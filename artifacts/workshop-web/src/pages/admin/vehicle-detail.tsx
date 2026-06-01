import { useGetVehicle, useGetVehicleServiceHistory, useUpdateVehicle, useGetLatestOilChange } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Car, User, ClipboardList, Droplets,
  Edit, Save, X, Hash, Calendar, Gauge,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-gray-100 text-gray-700",
  under_inspection: "bg-blue-100 text-blue-700",
  awaiting_approval: "bg-amber-100 text-amber-700",
  in_repair: "bg-indigo-100 text-indigo-700",
  ready_for_testing: "bg-teal-100 text-teal-700",
  ready_for_delivery: "bg-green-100 text-green-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function VehicleDetail() {
  const { id } = useParams();
  const vehicleId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: vehicle, isLoading } = useGetVehicle(vehicleId, {
    query: {
      enabled: !!vehicleId,
      onSuccess: (data: any) => setForm(data),
    } as any,
  });
  const { data: history } = useGetVehicleServiceHistory(vehicleId, {
    query: { enabled: !!vehicleId },
  });
  const { data: latestOil } = useGetLatestOilChange(vehicleId, {
    query: { enabled: !!vehicleId },
  });

  const updateVehicle = useUpdateVehicle();

  const handleSave = () => {
    updateVehicle.mutate({ id: vehicleId, data: form }, {
      onSuccess: () => {
        toast({ title: "Vehicle updated" });
        queryClient.invalidateQueries({ queryKey: ["getVehicle", vehicleId] });
        setEditing(false);
      },
      onError: () => toast({ title: "Failed to update vehicle", variant: "destructive" }),
    });
  };

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-[200px]" />
        <Skeleton className="h-[200px]" />
      </div>
    </div>
  );

  if (!vehicle) return (
    <div className="p-8 text-center text-muted-foreground">Vehicle not found</div>
  );

  const v = editing ? form : vehicle;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/admin/vehicles">
            <Button variant="ghost" className="-ml-3 -mt-1 mb-2 text-muted-foreground">
              <ArrowLeft className="w-4 h-4 mr-1" /> Vehicles
            </Button>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight font-mono">{vehicle.plate}</h1>
          <div className="flex gap-2 mt-1 flex-wrap">
            <Badge variant="outline" className="capitalize">{vehicle.vehicleId}</Badge>
            <Badge variant="outline" className="capitalize">{vehicle.type}</Badge>
            <Badge variant="outline">{vehicle.year}</Badge>
            {vehicle.color && <Badge variant="outline">{vehicle.color}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button size="sm" onClick={handleSave} disabled={updateVehicle.isPending}>
                <Save className="w-4 h-4 mr-1" />
                {updateVehicle.isPending ? "Saving..." : "Save"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setForm(vehicle); }}>
                <X className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(vehicle); setEditing(true); }}>
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Vehicle Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Car className="w-4 h-4 text-muted-foreground" /> Vehicle Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            {editing ? (
              <div className="space-y-3">
                {[
                  { key: "plate", label: "Plate" },
                  { key: "subModel", label: "Sub-Model" },
                  { key: "vin", label: "VIN" },
                  { key: "color", label: "Color" },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="text-xs text-muted-foreground">{label}</label>
                    <Input
                      value={form[key] ?? ""}
                      onChange={e => setForm((p: any) => ({ ...p, [key]: e.target.value }))}
                      className="mt-0.5"
                    />
                  </div>
                ))}
                <div>
                  <label className="text-xs text-muted-foreground">Type</label>
                  <select className="mt-0.5 w-full h-9 rounded-md border px-3 text-sm bg-background" value={form.type ?? ""} onChange={e => setForm((p: any) => ({ ...p, type: e.target.value }))}>
                    <option value="vito">Vito</option>
                    <option value="sprinter">Sprinter</option>
                    <option value="atego">Atego</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Gearbox</label>
                  <select className="mt-0.5 w-full h-9 rounded-md border px-3 text-sm bg-background" value={form.gearboxType ?? ""} onChange={e => setForm((p: any) => ({ ...p, gearboxType: e.target.value }))}>
                    <option value="manual">Manual</option>
                    <option value="automatic">Automatic</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Current Mileage (km)</label>
                  <Input type="number" value={form.currentMileage ?? ""} onChange={e => setForm((p: any) => ({ ...p, currentMileage: Number(e.target.value) }))} className="mt-0.5" />
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                {[
                  { icon: Hash, label: "VehicleID", value: vehicle.vehicleId },
                  { icon: Car, label: "Type", value: `${vehicle.type} ${vehicle.subModel ?? ""}`.trim(), cls: "capitalize" },
                  { icon: Calendar, label: "Year", value: vehicle.year },
                  { icon: Gauge, label: "Mileage", value: vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} km` : "—" },
                  { icon: Hash, label: "VIN", value: vehicle.vin || "—", mono: true },
                  { icon: Hash, label: "Gearbox", value: vehicle.gearboxType ?? "—", cls: "capitalize" },
                ].map(({ icon: Icon, label, value, cls, mono }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground w-20 shrink-0">{label}</span>
                    <span className={`${mono ? "font-mono text-xs" : ""} ${cls ?? ""}`}>{String(value)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {/* Owner */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" /> Owner
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(vehicle as any).customer ? (
                <div className="text-sm space-y-1">
                  <p className="font-medium">{(vehicle as any).customer.fullName}</p>
                  <p className="text-muted-foreground">{(vehicle as any).customer.phone}</p>
                  <Link href={`/admin/customers/${(vehicle as any).customer.id}`}>
                    <span className="text-primary text-xs hover:underline cursor-pointer">View customer profile</span>
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No owner linked</p>
              )}
            </CardContent>
          </Card>

          {/* Oil Change Status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Droplets className="w-4 h-4 text-muted-foreground" /> Oil Change Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {latestOil ? (
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Changed</span>
                    <span>{new Date((latestOil as any).changeDate).toLocaleDateString("en-GB")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">At Mileage</span>
                    <span>{(latestOil as any).mileageAtChange?.toLocaleString()} km</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Next Due</span>
                    <span className={(latestOil as any).isOverdue ? "text-red-600 font-medium" : ""}>
                      {(latestOil as any).nextChangeMileage?.toLocaleString()} km
                    </span>
                  </div>
                  {(latestOil as any).isOverdue && (
                    <Badge variant="outline" className="bg-red-100 text-red-700 mt-1">Overdue</Badge>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No oil change records</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Service History */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-muted-foreground" /> Service History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!history || (history as any[]).length === 0 ? (
            <p className="text-sm text-muted-foreground">No service history</p>
          ) : (
            <div className="space-y-2">
              {(history as any[]).map((wo: any) => (
                <button
                  key={wo.id}
                  className="w-full text-left border rounded-md px-4 py-3 hover:bg-muted/50 hover:border-primary/30 transition-colors"
                  onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-sm font-mono">{wo.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(wo.createdAt).toLocaleDateString("en-GB")} · {wo.serviceTypes?.join(", ") || "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={`text-xs capitalize ${STATUS_COLORS[wo.status] ?? ""}`}>
                        {wo.status?.replace(/_/g, " ")}
                      </Badge>
                      {wo.actualCost && (
                        <p className="text-xs text-muted-foreground mt-1">SAR {Number(wo.actualCost).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
