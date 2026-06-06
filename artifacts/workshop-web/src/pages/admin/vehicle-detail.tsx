import { useGetVehicle, useGetVehicleServiceHistory, useUpdateVehicle, useGetLatestOilChange, getGetVehicleServiceHistoryQueryKey, getGetLatestOilChangeQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Car, User, ClipboardList, Droplets,
  Edit, Activity, Settings2, ChevronRight
} from "lucide-react";

export default function VehicleDetail() {
  const { t } = useTranslation(["vehicles", "common"]);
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
        toast({ title: t("vehicles:toast.updated") });
        queryClient.invalidateQueries({ queryKey: ["getGetVehicle", vehicleId] });
        setEditing(false);
      },
      onError: () => toast({ title: t("vehicles:toast.updateFailed"), variant: "destructive" }),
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
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-4">{t("vehicles:detail.notFound")}</p>
      <Link href="/admin/vehicles">
        <Button variant="outline" className="font-bold tracking-widest uppercase text-xs">{t("vehicles:detail.returnToFleet")}</Button>
      </Link>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <Link href="/admin/vehicles">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground hover:text-foreground font-bold text-[10px] uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5 me-1 rtl-mirror" /> {t("vehicles:detail.fleetRegistry")}
            </Button>
          </Link>
          <div className="flex items-center gap-4 mt-1">
             <div className="bg-foreground text-background px-4 py-1.5 rounded border border-border shadow-[0_2px_10px_rgba(0,0,0,0.1)]">
                <h1 className="text-3xl font-black tracking-widest font-mono leading-none">{vehicle.plate}</h1>
             </div>
          </div>
          <div className="flex gap-3 mt-4 font-mono text-xs items-center flex-wrap">
            <span className="text-muted-foreground text-[10px] uppercase tracking-widest font-sans font-bold">{t("vehicles:detail.idLabel")}</span>
            <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{vehicle.vehicleId}</span>
            <span className="mx-1 border-s border-border/50 h-4"></span>
            <Badge className="uppercase tracking-widest text-[10px] font-bold px-2.5 py-0.5 rounded-sm bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">
               {vehicle.type}
            </Badge>
            {vehicle.year && (
               <Badge variant="outline" className="text-[10px] px-2.5 py-0.5 border-border/60 bg-background font-mono">
                 {vehicle.year}
               </Badge>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(vehicle); }} className="font-bold text-[10px] tracking-widest uppercase">
                {t("vehicles:detail.cancel")}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateVehicle.isPending} className="font-bold text-[10px] tracking-widest uppercase shadow-sm">
                {updateVehicle.isPending ? t("vehicles:detail.saving") : t("vehicles:detail.saveSpecs")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(vehicle); setEditing(true); }} className="font-bold text-[10px] tracking-widest uppercase shadow-sm bg-card">
              <Edit className="w-3 h-3 me-1.5" /> {t("vehicles:detail.editSpecs")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
         {/* Left Col: Specs */}
         <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <Settings2 className="w-3.5 h-3.5 text-primary" /> {t("vehicles:specs.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {editing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.plate")}</label>
                      <Input value={form.plate ?? ""} onChange={e => setForm((p: any) => ({ ...p, plate: e.target.value }))} className="font-mono text-sm h-10 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.type")}</label>
                      <select className="w-full h-10 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.type ?? ""} onChange={e => setForm((p: any) => ({ ...p, type: e.target.value }))}>
                        <option value="vito">Vito</option>
                        <option value="sprinter">Sprinter</option>
                        <option value="atego">Atego</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.subModel")}</label>
                      <Input value={form.subModel ?? ""} onChange={e => setForm((p: any) => ({ ...p, subModel: e.target.value }))} className="text-sm h-10 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.year")}</label>
                      <Input type="number" value={form.year ?? ""} onChange={e => setForm((p: any) => ({ ...p, year: parseInt(e.target.value) }))} className="font-mono text-sm h-10 bg-background border-border/60" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.vin")}</label>
                      <Input value={form.vin ?? ""} onChange={e => setForm((p: any) => ({ ...p, vin: e.target.value }))} className="font-mono text-sm uppercase h-10 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.currentMileage")}</label>
                      <Input type="number" value={form.currentMileage ?? ""} onChange={e => setForm((p: any) => ({ ...p, currentMileage: Number(e.target.value) }))} className="font-mono text-sm h-10 bg-background border-border/60" />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.color")}</label>
                      <Input value={form.color ?? ""} onChange={e => setForm((p: any) => ({ ...p, color: e.target.value }))} className="text-sm h-10 bg-background border-border/60" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("vehicles:form.gearbox")}</label>
                      <select className="w-full h-10 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.gearboxType ?? ""} onChange={e => setForm((p: any) => ({ ...p, gearboxType: e.target.value }))}>
                        <option value="manual">{t("vehicles:form.manual")}</option>
                        <option value="automatic">{t("vehicles:form.automatic")}</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-8 gap-x-6">
                    <div className="flex flex-col">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.modelVariant")}</span>
                       <span className="font-black text-lg capitalize text-foreground">{vehicle.type} {vehicle.subModel}</span>
                    </div>
                    <div className="flex flex-col md:col-span-2">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.chassisVin")}</span>
                       <span className="font-mono text-sm font-bold px-3 py-1.5 bg-background rounded-sm border border-border/60 w-fit shadow-sm">{vehicle.vin || t("vehicles:specs.notRecorded")}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.odometer")}</span>
                       <span className="font-mono font-bold text-base bg-muted/50 w-fit px-2 py-0.5 rounded-sm">{vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} ${t("vehicles:km")}` : "—"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.transmission")}</span>
                       <span className="font-bold text-sm capitalize">{vehicle.gearboxType || "—"}</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.colorCode")}</span>
                       <div className="flex items-center gap-2">
                         {vehicle.color && <div className="w-3 h-3 rounded-full border border-border" style={{ backgroundColor: vehicle.color.toLowerCase() }}></div>}
                         <span className="font-bold text-sm capitalize">{vehicle.color || "—"}</span>
                       </div>
                    </div>
                    <div className="flex flex-col col-span-2 md:col-span-3 border-t border-border/50 pt-4 mt-2">
                       <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{t("vehicles:specs.registryEntry")}</span>
                       <span className="font-mono text-xs font-medium text-muted-foreground">{formatDate(vehicle.createdAt)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Service History Table */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardList className="w-3.5 h-3.5 text-primary" /> {t("vehicles:serviceLog.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {!history || (history as any[]).length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center">
                     <Activity className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t("vehicles:serviceLog.empty")}</p>
                  </div>
                ) : (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-5 py-3 font-semibold">{t("vehicles:serviceLog.orderId")}</th>
                           <th className="px-5 py-3 font-semibold">{t("common:labels.date")}</th>
                           <th className="px-5 py-3 font-semibold">{t("common:labels.status")}</th>
                           <th className="px-5 py-3 w-10"></th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(history as any[]).map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/30 cursor-pointer group transition-colors"
                          >
                             <td className="px-5 py-3.5 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-5 py-3.5 font-mono text-xs font-medium text-muted-foreground">
                                {formatDate(wo.createdAt)}
                             </td>
                             <td className="px-5 py-3.5">
                               <Badge variant="outline" className="text-[9px] px-2 py-0.5 uppercase tracking-widest font-bold bg-background border-border/60">
                                 {wo.status ? t(`common:status.${wo.status}`) : ""}
                               </Badge>
                             </td>
                             <td className="px-5 py-3.5 text-end">
                                <div className="w-6 h-6 rounded-full flex items-center justify-center group-hover:bg-primary/10 transition-colors ms-auto">
                                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors rtl-mirror" />
                                </div>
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
            <Card className="shadow-sm border-border/60 bg-card hover:border-border transition-colors">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-primary" /> {t("vehicles:owner.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {(vehicle as any).customer ? (
                  <div className="flex flex-col">
                     <h3 className="font-black text-xl tracking-tight mb-2">{(vehicle as any).customer.fullName}</h3>
                     <div className="flex items-center gap-2 bg-background border border-border/60 px-3 py-1.5 rounded-sm w-fit shadow-sm">
                        <span className="font-mono text-sm font-bold text-muted-foreground">{(vehicle as any).customer.phone}</span>
                     </div>
                     <Link href={`/admin/customers/${(vehicle as any).customer.id}`}>
                        <Button variant="outline" size="sm" className="mt-5 font-bold text-[10px] uppercase tracking-widest w-full border-border/60 shadow-sm">
                           {t("vehicles:owner.viewProfile")}
                        </Button>
                     </Link>
                  </div>
                ) : (
                  <div className="text-center py-6 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                     {t("vehicles:owner.empty")}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Oil Change Tracker */}
            <Card className={`shadow-sm relative overflow-hidden transition-all duration-300 ${
               (latestOil as any)?.isOverdue 
               ? 'border-destructive bg-destructive/5 shadow-[0_0_20px_rgba(220,38,38,0.15)]' 
               : 'border-border/60 bg-card'
            }`}>
              {(latestOil as any)?.isOverdue && (
                 <div className="absolute top-0 start-0 w-full h-1 bg-destructive animate-pulse"></div>
              )}
              <CardHeader className={`pb-3 border-b border-border/50 ${(latestOil as any)?.isOverdue ? 'bg-destructive/10' : 'bg-muted/30'}`}>
                <CardTitle className={`text-[10px] uppercase tracking-widest font-bold flex items-center gap-2 ${(latestOil as any)?.isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                  <Droplets className="w-3.5 h-3.5" /> {t("vehicles:oil.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                {latestOil ? (
                  <>
                     <div className="flex items-center justify-between px-2">
                        <div className="flex flex-col">
                           <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("vehicles:oil.lastService")}</span>
                           <span className="font-mono font-bold text-sm mt-0.5">{formatDate((latestOil as any).changeDate)}</span>
                        </div>
                        <div className="flex flex-col text-end">
                           <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("vehicles:oil.atOdometer")}</span>
                           <span className="font-mono font-bold text-sm mt-0.5">{(latestOil as any).mileageAtChange?.toLocaleString()} {t("vehicles:km")}</span>
                        </div>
                     </div>
                     
                     <div className={`p-4 rounded-md border ${(latestOil as any).isOverdue ? 'bg-background border-destructive text-destructive' : 'bg-muted/50 border-border/60 text-foreground'}`}>
                        <div className="flex items-center justify-between mb-1">
                           <span className={`text-[9px] uppercase tracking-widest font-black ${(latestOil as any).isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>{t("vehicles:oil.nextDue")}</span>
                           <span className="font-mono font-black text-xl tracking-tight">
                              {(latestOil as any).nextChangeMileage?.toLocaleString()} {t("vehicles:km")}
                           </span>
                        </div>
                        {(latestOil as any).isOverdue && (
                           <div className="mt-3 flex justify-center">
                              <Badge variant="destructive" className="text-[10px] font-black uppercase tracking-widest px-3 py-1 animate-pulse">
                                 {t("vehicles:oil.overdue")}
                              </Badge>
                           </div>
                        )}
                     </div>
                  </>
                ) : (
                  <div className="text-center py-6 flex flex-col items-center">
                     <Droplets className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t("vehicles:oil.empty")}</span>
                  </div>
                )}
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}