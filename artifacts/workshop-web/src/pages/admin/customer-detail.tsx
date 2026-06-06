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
  Edit, Save, X, Hash, ChevronRight, Activity, Mail,
  User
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
      <div className="p-8 text-center mt-20">
        <p className="text-muted-foreground mb-4">{t("customers:detail.newCustomerNotice")}</p>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide">{t("customers:detail.openIntake")}</Button>
      </div>
    );
  }

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-[200px]" />
        <Skeleton className="h-[200px] lg:col-span-2" />
      </div>
    </div>
  );

  if (!customer) return (
    <div className="p-8 text-center text-muted-foreground">{t("customers:detail.notFound")}</div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link href="/admin/customers">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground font-semibold text-xs tracking-wider">
              <ArrowLeft className="w-4 h-4 me-1 rtl-mirror" /> {t("customers:detail.registry")}
            </Button>
          </Link>
          <div className="flex items-center gap-3">
             <h1 className="text-4xl font-extrabold tracking-tight">{customer.fullName}</h1>
             {customer.isActive ? (
               <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 uppercase tracking-wider text-[10px] font-bold px-2 py-0">{t("customers:active")}</Badge>
             ) : (
               <Badge variant="outline" className="bg-zinc-100 text-zinc-500 border-zinc-200 uppercase tracking-wider text-[10px] font-bold px-2 py-0">{t("customers:inactive")}</Badge>
             )}
          </div>
          <div className="flex gap-2 mt-3 font-mono text-sm items-center">
            <span className="text-muted-foreground">{t("customers:detail.idLabel")}</span>
            <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{customer.customerId}</span>
            <span className="mx-2 text-border">|</span>
            <Badge variant="secondary" className="uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 rounded-sm">
               {t(`customers:customerType.${customer.customerType}`)}
            </Badge>
          </div>
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(customer); }} className="font-bold text-xs tracking-wider">
                {t("common:actions.cancel")}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateCustomer.isPending} className="font-bold text-xs tracking-wider">
                {updateCustomer.isPending ? t("customers:detail.saving") : t("customers:detail.saveProfile")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(customer); setEditing(true); }} className="font-bold text-xs tracking-wider shadow-sm">
              <Edit className="w-3.5 h-3.5 me-1.5" /> {t("common:actions.edit")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Left Column: Info & Stats */}
         <div className="space-y-6">
            {/* KPI Summary */}
            {summary && (
              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-primary/5 border-primary/20 shadow-none">
                   <CardContent className="p-4">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-primary mb-1">{t("customers:detail.lifetimeValue")}</p>
                      <p className="text-xl font-extrabold font-mono tracking-tight text-foreground">{t("common:currency")} {sarToJod(Number((summary as any).totalSpend ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</p>
                   </CardContent>
                </Card>
                <Card className="shadow-none border-border/60 bg-card">
                   <CardContent className="p-4">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">{t("customers:detail.totalOrders")}</p>
                      <p className="text-xl font-extrabold font-mono tracking-tight">{Number((summary as any).totalOrders ?? 0)}</p>
                   </CardContent>
                </Card>
              </div>
            )}

            {/* Profile Form/View */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" /> {t("customers:detail.profileData")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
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
                        <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">{label}</label>
                        <Input
                          value={form[key] ?? ""}
                          onChange={e => setForm((p: any) => ({ ...p, [key]: e.target.value }))}
                          className="h-9 text-sm font-medium bg-background border-border/60 focus-visible:ring-1"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                       </div>
                       <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("common:labels.phone")}</span>
                          <span className="font-mono text-sm font-medium">{customer.phone || "—"}</span>
                       </div>
                    </div>
                    
                    {customer.companyName && (
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                             <Building2 className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("customers:detail.corporate")}</span>
                             <span className="font-medium text-sm">{customer.companyName}</span>
                             {customer.taxNumber && <span className="font-mono text-[10px] text-muted-foreground mt-0.5">{t("customers:detail.vatPrefix")} {customer.taxNumber}</span>}
                          </div>
                       </div>
                    )}

                    {(customer.address || customer.city) && (
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                             <MapPin className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("customers:table.location")}</span>
                             <span className="font-medium text-sm">{[customer.address, customer.city].filter(Boolean).join(", ")}</span>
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
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Car className="w-4 h-4 text-primary" /> {t("customers:detail.fleet", { count: vehicles?.length || 0 })}
                </CardTitle>
                <Button size="sm" variant="ghost" className="h-6 text-[10px] font-bold tracking-wider px-2" onClick={() => setLocation("/admin/intake")}>
                   {t("customers:detail.addVehicle")}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {vehicles?.length === 0 ? (
                  <div className="p-8 text-center">
                     <Car className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                     <p className="text-sm font-medium text-muted-foreground">{t("customers:detail.noVehicles")}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {vehicles?.map((v: any) => (
                      <div 
                        key={v.id}
                        className="p-4 hover:bg-muted/30 transition-colors flex items-center justify-between group cursor-pointer"
                        onClick={() => setLocation(`/admin/vehicles/${v.id}`)}
                      >
                         <div className="flex items-center gap-4">
                            <div className="bg-background border border-border/80 px-2 py-1 rounded shadow-sm">
                               <span className="font-mono font-bold tracking-widest text-sm">{v.plate}</span>
                            </div>
                            <div className="flex flex-col">
                               <span className="font-semibold text-sm capitalize group-hover:text-primary transition-colors">{v.type} {v.subModel}</span>
                               <span className="text-xs text-muted-foreground font-mono">{v.year} · {v.color || t("customers:detail.standard")}</span>
                            </div>
                         </div>
                         <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors rtl-mirror" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* History Table */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-primary" /> {t("customers:detail.serviceLedger")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {workOrders?.length === 0 ? (
                  <div className="p-8 text-center">
                     <Activity className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                     <p className="text-sm font-medium text-muted-foreground">{t("customers:detail.noServiceHistory")}</p>
                  </div>
                ) : (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-4 py-2 font-medium">{t("customers:detail.ledger.orderId")}</th>
                           <th className="px-4 py-2 font-medium">{t("customers:detail.ledger.vehicle")}</th>
                           <th className="px-4 py-2 font-medium">{t("customers:detail.ledger.status")}</th>
                           <th className="px-4 py-2 font-medium text-end">{t("customers:detail.ledger.value")}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {workOrders?.map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/40 cursor-pointer group transition-colors"
                          >
                             <td className="px-4 py-3 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-4 py-3">
                                <span className="font-mono text-xs px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded border border-border/50 inline-block me-2">
                                  {wo.vehicle?.plate}
                                </span>
                             </td>
                             <td className="px-4 py-3">
                               <Badge variant="outline" className="text-[9px] px-1.5 py-0 uppercase tracking-wider font-bold bg-background">
                                 {t(`common:status.${wo.status}`)}
                               </Badge>
                             </td>
                             <td className="px-4 py-3 text-end font-mono font-medium text-xs">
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
