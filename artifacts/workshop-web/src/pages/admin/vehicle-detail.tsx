import { useGetVehicle, useGetVehicleServiceHistory, useUpdateVehicle, useGetLatestOilChange, getGetVehicleServiceHistoryQueryKey, getGetLatestOilChangeQueryKey } from "@workspace/api-client-react";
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
  Edit, Save, X, Hash, Calendar, Gauge, Activity, Settings2, ChevronRight
} from "lucide-react";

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
    query: { enabled: !!vehicleId, queryKey: getGetVehicleServiceHistoryQueryKey(vehicleId) },
  });
  
  const { data: latestOil } = useGetLatestOilChange(vehicleId, {
    query: { enabled: !!vehicleId, queryKey: getGetLatestOilChangeQueryKey(vehicleId) },
  });

  const updateVehicle = useUpdateVehicle();

  const handleSave = () => {
    updateVehicle.mutate({ id: vehicleId, data: form }, {
      onSuccess: () => {
        toast({ title: "Vehicle profile updated" });
        queryClient.invalidateQueries({ queryKey: ["getGetVehicle", vehicleId] });
        setEditing(false);
      },
      onError: () => toast({ title: "Update failed", variant: "destructive" }),
    });
  };

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-[400px] lg:col-span-2" />
        <Skeleton className="h-[400px]" />
      </div>
    </div>
  );

  if (!vehicle) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <Car className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-lg font-medium text-foreground">Vehicle Not Found</p>
      <Link href="/admin/vehicles">
        <Button variant="outline" className="mt-4 font-bold tracking-wide">RETURN TO FLEET</Button>
      </Link>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link href="/admin/vehicles">
            <Button variant="ghost" size="sm" className="-ml-3 mb-2 text-muted-foreground font-semibold text-xs tracking-wider">
              <ArrowLeft className="w-4 h-4 mr-1" /> FLEET REGISTRY
            </Button>
          </Link>
          <div className="flex items-center gap-4">
             <div className="bg-background border-2 border-border px-3 py-1 rounded-md shadow-sm">
                <h1 className="text-3xl font-extrabold tracking-widest font-mono">{vehicle.plate}</h1>
             </div>
          </div>
          <div className="flex gap-2 mt-3 font-mono text-sm items-center flex-wrap">
            <span className="text-muted-foreground text-xs uppercase tracking-wider font-sans font-semibold">ID:</span>
            <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50 text-xs">{vehicle.vehicleId}</span>
            <span className="mx-1 text-border">|</span>
            <Badge variant="secondary" className="uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 rounded-sm bg-primary/10 text-primary border-primary/20">
               {vehicle.type}
            </Badge>
            {vehicle.year && (
               <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-border/60">
                 {vehicle.year}
               </Badge>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(vehicle); }} className="font-bold text-xs tracking-wider">
                CANCEL
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateVehicle.isPending} className="font-bold text-xs tracking-wider">
                {updateVehicle.isPending ? "SAVING..." : "SAVE SPECS"}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(vehicle); setEditing(true); }} className="font-bold text-xs tracking-wider shadow-sm">
              <Edit className="w-3.5 h-3.5 mr-1.5" /> EDIT SPECS
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Left Col: Specs */}
         <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-primary" /> Technical Specifications
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                {editing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Plate</label>
                      <Input value={form.plate ?? ""} onChange={e => setForm((p: any) => ({ ...p, plate: e.target.value }))} className="font-mono text-sm h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Type</label>
                      <select className="w-full h-9 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.type ?? ""} onChange={e => setForm((p: any) => ({ ...p, type: e.target.value }))}>
                        <option value="vito">Vito</option>
                        <option value="sprinter">Sprinter</option>
                        <option value="atego">Atego</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Sub-Model</label>
                      <Input value={form.subModel ?? ""} onChange={e => setForm((p: any) => ({ ...p, subModel: e.target.value }))} className="text-sm h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Year</label>
                      <Input type="number" value={form.year ?? ""} onChange={e => setForm((p: any) => ({ ...p, year: parseInt(e.target.value) }))} className="font-mono text-sm h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">VIN Number</label>
                      <Input value={form.vin ?? ""} onChange={e => setForm((p: any) => ({ ...p, vin: e.target.value }))} className="font-mono text-sm uppercase h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Current Mileage</label>
                      <Input type="number" value={form.currentMileage ?? ""} onChange={e => setForm((p: any) => ({ ...p, currentMileage: Number(e.target.value) }))} className="font-mono text-sm h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Color</label>
                      <Input value={form.color ?? ""} onChange={e => setForm((p: any) => ({ ...p, color: e.target.value }))} className="text-sm h-9 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Gearbox</label>
                      <select className="w-full h-9 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.gearboxType ?? ""} onChange={e => setForm((p: any) => ({ ...p, gearboxType: e.target.value }))}>
                        <option value="manual">Manual</option>
                        <option value="automatic">Automatic</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Model Variant</span>
                       <span className="font-bold text-base capitalize">{vehicle.type} {vehicle.subModel}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Chassis / VIN</span>
                       <span className="font-mono text-xs font-semibold px-2 py-1 bg-muted rounded border border-border/50 w-fit">{vehicle.vin || "NOT RECORDED"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Odometer</span>
                       <span className="font-mono font-bold text-base">{vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} KM` : "—"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Transmission</span>
                       <span className="font-medium text-sm capitalize">{vehicle.gearboxType || "—"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Color Code</span>
                       <span className="font-medium text-sm capitalize">{vehicle.color || "—"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">Registry Entry</span>
                       <span className="font-mono text-xs text-muted-foreground">{new Date(vehicle.createdAt).toLocaleDateString("en-GB")}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Service History Table */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-primary" /> Service Log
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {!history || (history as any[]).length === 0 ? (
                  <div className="p-8 text-center">
                     <Activity className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                     <p className="text-sm font-medium text-muted-foreground">No service records found</p>
                  </div>
                ) : (
                  <table className="w-full text-sm text-left">
                     <thead className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-4 py-2 font-medium">Order ID</th>
                           <th className="px-4 py-2 font-medium">Date</th>
                           <th className="px-4 py-2 font-medium">Status</th>
                           <th className="px-4 py-2 w-10"></th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(history as any[]).map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/40 cursor-pointer group transition-colors"
                          >
                             <td className="px-4 py-3 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                {new Date(wo.createdAt).toLocaleDateString("en-GB")}
                             </td>
                             <td className="px-4 py-3">
                               <Badge variant="outline" className="text-[9px] px-1.5 py-0 uppercase tracking-wider font-bold bg-background">
                                 {wo.status?.replace(/_/g, " ")}
                               </Badge>
                             </td>
                             <td className="px-4 py-3 text-right">
                                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors inline-block" />
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
         </div>

         {/* Right Col: Owner & Oil */}
         <div className="space-y-6">
            {/* Owner Info */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" /> Registered Owner
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                {(vehicle as any).customer ? (
                  <div className="flex flex-col">
                     <h3 className="font-extrabold text-lg tracking-tight">{(vehicle as any).customer.fullName}</h3>
                     <span className="font-mono text-sm text-muted-foreground mt-1">{(vehicle as any).customer.phone}</span>
                     <Link href={`/admin/customers/${(vehicle as any).customer.id}`}>
                        <Button variant="outline" size="sm" className="mt-4 font-bold text-xs tracking-wider w-full">
                           VIEW PROFILE
                        </Button>
                     </Link>
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground text-sm font-medium">
                     No owner linked to this vehicle.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Oil Change Tracker */}
            <Card className={`shadow-sm border-border/60 relative overflow-hidden ${(latestOil as any)?.isOverdue ? 'border-destructive/40 shadow-[0_0_15px_rgba(220,38,38,0.1)]' : ''}`}>
              {(latestOil as any)?.isOverdue && (
                 <div className="absolute top-0 left-0 w-full h-1 bg-destructive"></div>
              )}
              <CardHeader className="bg-muted/10 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Droplets className={`w-4 h-4 ${(latestOil as any)?.isOverdue ? 'text-destructive' : 'text-primary'}`} /> Lube Service Tracker
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                {latestOil ? (
                  <>
                     <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                           <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Last Service</span>
                           <span className="font-mono font-medium text-sm">{new Date((latestOil as any).changeDate).toLocaleDateString("en-GB")}</span>
                        </div>
                        <div className="flex flex-col text-right">
                           <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">At Odometer</span>
                           <span className="font-mono font-medium text-sm">{(latestOil as any).mileageAtChange?.toLocaleString()} KM</span>
                        </div>
                     </div>
                     
                     <div className="bg-muted/50 p-3 rounded-md border border-border/50">
                        <div className="flex items-center justify-between mb-1">
                           <span className="text-[10px] uppercase tracking-wider font-extrabold text-foreground">Next Due</span>
                           <span className={`font-mono font-bold text-base ${(latestOil as any).isOverdue ? 'text-destructive' : 'text-primary'}`}>
                              {(latestOil as any).nextChangeMileage?.toLocaleString()} KM
                           </span>
                        </div>
                        {(latestOil as any).isOverdue && (
                           <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-destructive bg-destructive/10 px-2 py-1 rounded inline-block">
                              SERVICE OVERDUE
                           </div>
                        )}
                     </div>
                  </>
                ) : (
                  <div className="text-center py-4 text-muted-foreground text-sm font-medium">
                     No lube service data on file.
                  </div>
                )}
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}
