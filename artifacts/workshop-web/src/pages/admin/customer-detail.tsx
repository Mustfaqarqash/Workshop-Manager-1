import { useGetCustomer, useGetCustomerSummary, useListVehicles, useListWorkOrders, useUpdateCustomer, getGetCustomerSummaryQueryKey, getListVehiclesQueryKey, getListWorkOrdersQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { sarToJod } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Phone, MapPin, Building2, Car, ClipboardList,
  Edit, Activity, User, ChevronRight, DollarSign
} from "lucide-react";

export default function CustomerDetail() {
  const { t } = useTranslation(["customers", "common"]);
  const { id } = useParams();
  const isNew = id === "new";
  const customerId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(isNew);
  const [form, setForm] = useState<any>({});

  const { data: customer, isLoading } = useGetCustomer(customerId, {
    query: {
      enabled: !isNew && !!customerId,
      onSuccess: (data: any) => setForm(data),
    } as any,
  });
  const { data: summary } = useGetCustomerSummary(customerId, {
    query: { enabled: !isNew && !!customerId, queryKey: getGetCustomerSummaryQueryKey(customerId) },
  });
  const { data: vehicles } = useListVehicles(
    { customerId, limit: 20 },
    { query: { enabled: !isNew && !!customerId, queryKey: getListVehiclesQueryKey({ customerId, limit: 20 }) } }
  );
  const { data: workOrders } = useListWorkOrders(
    { customerId, limit: 10 },
    { query: { enabled: !isNew && !!customerId, queryKey: getListWorkOrdersQueryKey({ customerId, limit: 10 }) } }
  );

  const updateCustomer = useUpdateCustomer();

  const handleSave = () => {
    updateCustomer.mutate({ id: customerId, data: form }, {
      onSuccess: () => {
        toast({ title: t("customers:toast.updated") });
        queryClient.invalidateQueries({ queryKey: ["getGetCustomer", customerId] });
        setEditing(false);
      },
      onError: () => toast({ title: t("customers:toast.updateFailed"), variant: "destructive" }),
    });
  };

  if (isNew) {
    return (
      <div className="p-8 text-center mt-20 flex flex-col items-center">
        <User className="w-12 h-12 text-muted-foreground/30 mb-4" />
        <p className="text-muted-foreground mb-4 uppercase tracking-widest text-xs font-bold">{t("customers:detail.newCustomerNotice")}</p>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-widest uppercase text-xs">{t("customers:detail.openIntake")}</Button>
      </div>
    );
  }

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-[300px]" />
        <Skeleton className="h-[300px] lg:col-span-2" />
      </div>
    </div>
  );

  if (!customer) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <User className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-lg font-medium text-foreground">{t("customers:detail.notFound")}</p>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <Link href="/admin/customers">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground hover:text-foreground font-bold text-[10px] uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5 me-1 rtl-mirror" /> {t("customers:detail.registry")}
            </Button>
          </Link>
          <div className="flex items-center gap-4 mt-1">
             <h1 className="text-3xl font-black tracking-tight">{customer.fullName}</h1>
             {customer.isActive ? (
               <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 border-emerald-500/20 uppercase tracking-widest text-[10px] font-bold px-2 py-0.5 rounded-sm">{t("customers:active")}</Badge>
             ) : (
               <Badge className="bg-zinc-500/10 text-zinc-500 border-zinc-500/20 uppercase tracking-widest text-[10px] font-bold px-2 py-0.5 rounded-sm">{t("customers:inactive")}</Badge>
             )}
          </div>
          <div className="flex gap-3 mt-4 font-mono text-xs items-center">
            <span className="text-muted-foreground font-sans uppercase tracking-widest font-bold text-[10px]">{t("customers:detail.idLabel")}</span>
            <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{customer.customerId}</span>
            <span className="mx-1 border-s border-border/50 h-4"></span>
            <Badge variant="outline" className="uppercase tracking-widest text-[10px] font-bold px-2 py-0.5 rounded-sm bg-background border-border/60">
               {t(`customers:customerType.${customer.customerType}`)}
            </Badge>
          </div>
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(customer); }} className="font-bold text-[10px] uppercase tracking-widest">
                {t("common:actions.cancel")}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateCustomer.isPending} className="font-bold text-[10px] uppercase tracking-widest shadow-sm">
                {updateCustomer.isPending ? t("customers:detail.saving") : t("customers:detail.saveProfile")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(customer); setEditing(true); }} className="font-bold text-[10px] uppercase tracking-widest shadow-sm bg-card">
              <Edit className="w-3 h-3 me-1.5" /> {t("common:actions.edit")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
         {/* Left Column: Info & Stats */}
         <div className="space-y-6">
            {/* KPI Summary */}
            {summary && (
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-primary/5 border-primary/20 shadow-none">
                   <CardContent className="p-5 flex flex-col justify-center text-center">
                      <DollarSign className="w-4 h-4 text-primary mx-auto mb-2 opacity-50" />
                      <p className="text-[9px] uppercase tracking-widest font-bold text-primary mb-1">{t("customers:detail.lifetimeValue")}</p>
                      <p className="text-xl font-black font-mono tracking-tight text-foreground">{t("common:currency")} {sarToJod(Number((summary as any).totalSpend ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</p>
                   </CardContent>
                </Card>
                <Card className="shadow-none border-border/60 bg-muted/30">
                   <CardContent className="p-5 flex flex-col justify-center text-center">
                      <ClipboardList className="w-4 h-4 text-muted-foreground mx-auto mb-2 opacity-50" />
                      <p className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("customers:detail.totalOrders")}</p>
                      <p className="text-xl font-black font-mono tracking-tight">{Number((summary as any).totalOrders ?? 0)}</p>
                   </CardContent>
                </Card>
              </div>
            )}

            {/* Profile Form/View */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-primary" /> {t("customers:detail.profileData")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                {editing ? (
                  <div className="space-y-4">
                    {[
                      { key: "fullName", label: t("customers:detail.form.fullName") },
                      { key: "phone", label: t("customers:detail.form.phone") },
                      { key: "email", label: t("customers:detail.form.email") },
                      { key: "companyName", label: t("customers:detail.form.companyName") },
                      { key: "taxNumber", label: t("customers:detail.form.taxNumber") },
                      { key: "address", label: t("customers:detail.form.address") },
                      { key: "city", label: t("customers:detail.form.city") },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{label}</label>
                        <Input
                          value={form[key] ?? ""}
                          onChange={e => setForm((p: any) => ({ ...p, [key]: e.target.value }))}
                          className="h-10 text-sm font-medium bg-background border-border/60 focus-visible:ring-1"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-start gap-3">
                       <div className="w-8 h-8 rounded bg-background border border-border/60 flex items-center justify-center shrink-0 shadow-sm">
                          <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                       </div>
                       <div className="flex flex-col pt-0.5">
                          <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("common:labels.phone")}</span>
                          <span className="font-mono text-sm font-bold tracking-tight">{customer.phone || "—"}</span>
                       </div>
                    </div>
                    
                    {customer.companyName && (
                       <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded bg-background border border-border/60 flex items-center justify-center shrink-0 shadow-sm">
                             <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col pt-0.5">
                             <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("customers:detail.corporate")}</span>
                             <span className="font-bold text-sm">{customer.companyName}</span>
                             {customer.taxNumber && <span className="font-mono text-[10px] text-muted-foreground mt-1 bg-muted px-2 py-0.5 rounded-sm w-fit border border-border/40">{t("customers:detail.vatPrefix")} {customer.taxNumber}</span>}
                          </div>
                       </div>
                    )}

                    {(customer.address || customer.city) && (
                       <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded bg-background border border-border/60 flex items-center justify-center shrink-0 shadow-sm">
                             <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col pt-0.5">
                             <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("customers:table.location")}</span>
                             <span className="font-medium text-sm leading-relaxed">{[customer.address, customer.city].filter(Boolean).join(", ")}</span>
                          </div>
                       </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
         </div>

         {/* Right Column: Fleet & History */}
         <div className="lg:col-span-2 space-y-6">
            {/* Vehicles */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <Car className="w-3.5 h-3.5 text-primary" /> {t("customers:detail.fleet", { count: vehicles?.length || 0 })}
                </CardTitle>
                <Button size="sm" variant="ghost" className="h-6 text-[9px] font-bold tracking-widest uppercase px-2 hover:bg-background" onClick={() => setLocation("/admin/intake")}>
                   {t("customers:detail.addVehicle")}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {vehicles?.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center">
                     <Car className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t("customers:detail.noVehicles")}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/40">
                    {vehicles?.map((v: any) => (
                      <div 
                        key={v.id}
                        className="p-4 hover:bg-muted/30 transition-colors flex items-center justify-between group cursor-pointer"
                        onClick={() => setLocation(`/admin/vehicles/${v.id}`)}
                      >
                         <div className="flex items-center gap-4">
                            <div className="bg-background border border-border/80 px-3 py-1.5 rounded-sm shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                               <span className="font-mono font-black tracking-widest text-sm">{v.plate}</span>
                            </div>
                            <div className="flex flex-col">
                               <span className="font-bold text-sm capitalize group-hover:text-primary transition-colors">{v.type} {v.subModel}</span>
                               <span className="text-[11px] text-muted-foreground font-mono uppercase tracking-widest font-semibold mt-0.5">{v.year} · {v.color || t("customers:detail.standard")}</span>
                            </div>
                         </div>
                         <div className="w-8 h-8 rounded-full flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                            <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors rtl-mirror" />
                         </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* History Table */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardList className="w-3.5 h-3.5 text-primary" /> {t("customers:detail.serviceLedger")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {workOrders?.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center">
                     <Activity className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t("customers:detail.noServiceHistory")}</p>
                  </div>
                ) : (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-5 py-3 font-semibold">{t("customers:detail.ledger.orderId")}</th>
                           <th className="px-5 py-3 font-semibold">{t("customers:detail.ledger.vehicle")}</th>
                           <th className="px-5 py-3 font-semibold">{t("customers:detail.ledger.status")}</th>
                           <th className="px-5 py-3 font-semibold text-end">{t("customers:detail.ledger.value")}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {workOrders?.map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/30 cursor-pointer group transition-colors"
                          >
                             <td className="px-5 py-3.5 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-5 py-3.5">
                                <span className="font-mono text-[10px] px-2 py-0.5 bg-background text-foreground rounded-sm border border-border/60 inline-block font-bold">
                                  {wo.vehicle?.plate}
                                </span>
                             </td>
                             <td className="px-5 py-3.5">
                               <Badge variant="outline" className="text-[9px] px-2 py-0.5 uppercase tracking-widest font-bold bg-background border-border/60">
                                 {t(`common:status.${wo.status}`)}
                               </Badge>
                             </td>
                             <td className="px-5 py-3.5 text-end font-mono font-bold text-xs">
                                {wo.actualCost ? `${t("common:currency")} ${sarToJod(Number(wo.actualCost)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "—"}
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}