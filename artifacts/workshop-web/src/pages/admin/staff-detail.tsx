import { useGetStaff, useGetStaffPerformance, useListWorkOrders, useListSalaries, useUpdateStaff, useCreateStaff, getGetStaffPerformanceQueryKey, getListWorkOrdersQueryKey, getListSalariesQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { sarToJod } from "@/lib/currency";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Phone, Wrench, Star, TrendingUp,
  DollarSign, ClipboardList, Edit, User, Briefcase, ChevronRight
} from "lucide-react";

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 border-emerald-500/20",
  busy: "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20",
  on_leave: "bg-red-500/10 text-red-600 dark:text-red-500 border-red-500/20",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-zinc-100 text-zinc-700 border-zinc-200",
  under_inspection: "bg-blue-50 text-blue-700 border-blue-200",
  awaiting_approval: "bg-amber-50 text-amber-700 border-amber-200",
  in_repair: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ready_for_testing: "bg-teal-50 text-teal-700 border-teal-200",
  ready_for_delivery: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const SPECIALIZATION_OPTIONS = [
  "engine", "electrical", "ecu", "brakes", "suspension",
  "transmission", "ac", "turbo", "body", "general",
];

export default function StaffDetail() {
  const { id } = useParams();
  const isNew = id === "new";
  const staffId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation(["staff", "common"]);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(isNew);
  const [form, setForm] = useState<any>({
    fullName: "", phone: "", email: "", role: "mechanic",
    specialization: "", baseSalary: "", commissionPercent: "0",
    availability: "available", notes: "", password: "",
  });

  const { data: staff, isLoading } = useGetStaff(staffId, {
    query: {
      enabled: !isNew && !!staffId,
      onSuccess: (data: any) => setForm(data),
    } as any,
  });

  const { data: performance } = useGetStaffPerformance(staffId, {
    query: { enabled: !isNew && !!staffId, queryKey: getGetStaffPerformanceQueryKey(staffId) },
  });

  const { data: workOrders } = useListWorkOrders(
    { mechanicId: staffId, limit: 8 },
    { query: { enabled: !isNew && !!staffId, queryKey: getListWorkOrdersQueryKey({ mechanicId: staffId, limit: 8 }) } }
  );

  const { data: salaries } = useListSalaries(
    { staffId },
    { query: { enabled: !isNew && !!staffId, queryKey: getListSalariesQueryKey({ staffId }) } }
  );

  const updateStaff = useUpdateStaff();
  const createStaff = useCreateStaff();

  const handleSave = () => {
    if (isNew) {
      if (!form.fullName || !form.phone || !form.password) {
        toast({ title: t("common:toast.validationError"), description: t("staff:toast.requiredFields"), variant: "destructive" });
        return;
      }
      createStaff.mutate({ data: form }, {
        onSuccess: (data: any) => {
          toast({ title: t("staff:toast.profileCreated", { name: data.fullName }) });
          queryClient.invalidateQueries({ queryKey: ["listStaff"] });
          setLocation(`/admin/staff/${data.id}`);
        },
        onError: () => toast({ title: t("staff:toast.createFailed"), variant: "destructive" }),
      });
    } else {
      updateStaff.mutate({ id: staffId, data: form }, {
        onSuccess: () => {
          toast({ title: t("staff:toast.profileUpdated") });
          queryClient.invalidateQueries({ queryKey: ["getGetStaff", staffId] });
          setEditing(false);
        },
        onError: () => toast({ title: t("staff:toast.updateFailed"), variant: "destructive" }),
      });
    }
  };

  if (!isNew && isLoading) return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-[300px] lg:col-span-2" />
        <Skeleton className="h-[300px]" />
      </div>
    </div>
  );

  if (!isNew && !staff) return (
    <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
      <User className="w-12 h-12 text-muted-foreground/30 mb-4" />
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-4">{t("staff:detail.notFound")}</p>
      <Link href="/admin/staff">
        <Button variant="outline" className="font-bold tracking-widest uppercase text-xs">{t("staff:detail.returnToDirectory")}</Button>
      </Link>
    </div>
  );

  const EditForm = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div>
        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.fullName")}</label>
        <Input value={form.fullName ?? ""} onChange={e => setForm((p: any) => ({ ...p, fullName: e.target.value }))} className="h-10 font-medium bg-background border-border/60 focus-visible:ring-1" />
      </div>
      <div>
        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.phone")}</label>
        <Input value={form.phone ?? ""} onChange={e => setForm((p: any) => ({ ...p, phone: e.target.value }))} className="h-10 font-mono bg-background border-border/60 focus-visible:ring-1" />
      </div>
      <div className="sm:col-span-2">
        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.email")}</label>
        <Input value={form.email ?? ""} onChange={e => setForm((p: any) => ({ ...p, email: e.target.value }))} className="h-10 font-medium bg-background border-border/60 focus-visible:ring-1" />
      </div>
      {isNew && (
        <div className="sm:col-span-2">
          <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.password")}</label>
          <Input type="password" value={form.password ?? ""} onChange={e => setForm((p: any) => ({ ...p, password: e.target.value }))} className="h-10 font-mono tracking-widest bg-background border-border/60 focus-visible:ring-1" />
        </div>
      )}
      <div className="border-t border-border/50 col-span-1 sm:col-span-2 mt-2 pt-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
         <div>
           <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.systemRole")}</label>
           <select className="w-full h-10 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.role ?? "mechanic"} onChange={e => setForm((p: any) => ({ ...p, role: e.target.value }))}>
             <option value="mechanic">{t("common:roles.mechanic")}</option>
             <option value="receptionist">{t("common:roles.receptionist")}</option>
             <option value="admin">{t("common:roles.admin")}</option>
           </select>
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.specialization")}</label>
           <select className="w-full h-10 rounded-md border border-border/60 px-3 text-sm font-medium bg-background capitalize" value={form.specialization ?? ""} onChange={e => setForm((p: any) => ({ ...p, specialization: e.target.value }))}>
             <option value="">{t("staff:form.generalOption")}</option>
             {SPECIALIZATION_OPTIONS.map(o => <option key={o} value={o}>{t(`staff:specializations.${o}`)}</option>)}
           </select>
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.status")}</label>
           <select className="w-full h-10 rounded-md border border-border/60 px-3 text-sm font-medium bg-background capitalize" value={form.availability ?? "available"} onChange={e => setForm((p: any) => ({ ...p, availability: e.target.value }))}>
             <option value="available">{t("staff:availability.available")}</option>
             <option value="busy">{t("staff:availability.busy")}</option>
             <option value="on_leave">{t("staff:availability.on_leave")}</option>
           </select>
         </div>
      </div>
      
      <div className="border-t border-border/50 col-span-1 sm:col-span-2 mt-2 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
         <div>
           <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.baseSalary")} ({t("common:currency")})</label>
           <Input type="number" value={form.baseSalary ?? ""} onChange={e => setForm((p: any) => ({ ...p, baseSalary: e.target.value }))} className="h-10 font-mono bg-background border-border/60 focus-visible:ring-1" />
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.commissionRate")}</label>
           <Input type="number" value={form.commissionPercent ?? "0"} onChange={e => setForm((p: any) => ({ ...p, commissionPercent: e.target.value }))} className="h-10 font-mono bg-background border-border/60 focus-visible:ring-1" />
         </div>
      </div>
      
      <div className="col-span-1 sm:col-span-2 mt-2 pt-5 border-t border-border/50">
        <label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground block mb-1.5">{t("staff:form.internalNotes")}</label>
        <textarea className="w-full min-h-[100px] rounded-md border border-border/60 px-3 py-2 text-sm bg-background resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" value={form.notes ?? ""} onChange={e => setForm((p: any) => ({ ...p, notes: e.target.value }))} />
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <Link href="/admin/staff">
            <Button variant="ghost" size="sm" className="-ms-3 mb-2 text-muted-foreground hover:text-foreground font-bold text-[10px] uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5 me-1 rtl-mirror" /> {t("staff:detail.directory")}
            </Button>
          </Link>
          {isNew ? (
            <h1 className="text-3xl font-black tracking-tight mt-1">{t("staff:detail.onboardTitle")}</h1>
          ) : (
            <>
              <h1 className="text-3xl font-black tracking-tight mt-1">{staff?.fullName}</h1>
              <div className="flex gap-3 mt-4 font-mono text-xs items-center flex-wrap">
                <span className="text-muted-foreground text-[10px] uppercase tracking-widest font-sans font-bold">{t("staff:detail.idLabel")}</span>
                <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50">{staff?.id}</span>
                <span className="mx-1 border-s border-border/50 h-4"></span>
                <Badge variant="secondary" className="uppercase tracking-widest text-[10px] font-bold px-2 py-0.5 rounded-sm bg-background border-border/60">
                   {staff?.role ? t(`common:roles.${staff.role}`) : ""}
                </Badge>
                {staff?.specialization && (
                   <Badge variant="outline" className="uppercase tracking-widest text-[10px] font-bold px-2 py-0.5 rounded-sm border-border/60 bg-background">
                     {t(`staff:specializations.${staff.specialization}`)}
                   </Badge>
                )}
                <Badge className={`text-[10px] px-2 py-0.5 uppercase tracking-widest font-bold border rounded-sm hover:bg-transparent ${AVAILABILITY_COLORS[staff?.availability ?? ""] ?? "bg-zinc-100"}`} variant="outline">
                  {staff?.availability ? t(`staff:availability.${staff.availability}`) : ""}
                </Badge>
              </div>
            </>
          )}
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              {!isNew && (
                <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(staff); }} className="font-bold text-[10px] tracking-widest uppercase">
                  {t("staff:detail.cancel")}
                </Button>
              )}
              <Button size="sm" onClick={handleSave} disabled={updateStaff.isPending || createStaff.isPending} className="font-bold text-[10px] tracking-widest uppercase shadow-sm">
                {(updateStaff.isPending || createStaff.isPending) ? t("staff:detail.saving") : isNew ? t("staff:detail.createProfile") : t("staff:detail.saveData")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(staff); setEditing(true); }} className="font-bold text-[10px] tracking-widest uppercase shadow-sm bg-card">
              <Edit className="w-3 h-3 me-1.5" /> {t("staff:detail.editFile")}
            </Button>
          )}
        </div>
      </div>

      {/* Form view */}
      {editing && (
        <Card className="shadow-sm border-border/60 bg-card animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
            <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-primary" /> {t("staff:detail.dataFile")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <EditForm />
          </CardContent>
        </Card>
      )}

      {/* Dashboard View */}
      {!isNew && !editing && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 fill-mode-both">
          
          <div className="lg:col-span-2 space-y-6">
            {/* KPI Cards */}
            {performance && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: t("staff:kpi.jobsCompleted"), value: (performance as any).ordersCompleted ?? 0 },
                  { label: t("staff:kpi.ratingAvg"), value: (performance as any).avgRating ? `${Number((performance as any).avgRating).toFixed(1)}` : "—", star: true },
                  { label: t("staff:kpi.revenueGen"), value: `${t("common:currency")} ${sarToJod(Number((performance as any).revenueGenerated ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`, small: true },
                  { label: t("staff:kpi.activeItems"), value: staff?.activeOrderCount ?? 0, hl: (staff?.activeOrderCount ?? 0) > 0 },
                ].map(({ label, value, star, hl, small }) => (
                  <Card key={label} className={`shadow-none border-border/60 ${hl ? 'border-primary/40 bg-primary/5' : 'bg-muted/30'}`}>
                    <CardContent className="p-5 flex flex-col justify-center h-full">
                      <p className={`text-[9px] uppercase tracking-widest font-bold mb-2 ${hl ? 'text-primary' : 'text-muted-foreground'}`}>{label}</p>
                      <div className="flex items-center gap-2">
                         <p className={`font-black font-mono tracking-tight ${small ? 'text-lg' : 'text-3xl'} ${hl ? 'text-foreground' : ''}`}>
                            {value}
                         </p>
                         {star && value !== "—" && <Star className="w-4 h-4 text-amber-500 fill-amber-500 -mt-1" />}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Recent Orders */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5 text-primary" /> {t("staff:assignments.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {workOrders && (workOrders as any[]).length > 0 ? (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-5 py-3 font-semibold">{t("staff:assignments.orderId")}</th>
                           <th className="px-5 py-3 font-semibold">{t("staff:assignments.vehicle")}</th>
                           <th className="px-5 py-3 font-semibold">{t("staff:assignments.status")}</th>
                           <th className="px-5 py-3 w-10"></th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(workOrders as any[]).map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/30 cursor-pointer group transition-colors"
                          >
                             <td className="px-5 py-3.5 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                   <span className="font-mono font-bold text-xs px-2 py-0.5 bg-background text-foreground rounded-sm border border-border/60 shadow-sm">
                                     {wo.vehicle?.plate}
                                   </span>
                                   <span className="text-xs text-muted-foreground font-medium capitalize">{wo.vehicle?.type}</span>
                                </div>
                             </td>
                             <td className="px-5 py-3.5">
                               <Badge variant="outline" className={`text-[9px] px-2 py-0.5 uppercase tracking-widest font-bold border rounded-sm ${STATUS_COLORS[wo.status] ?? "bg-zinc-100"}`}>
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
                ) : (
                  <div className="p-8 text-center flex flex-col items-center">
                     <ClipboardList className="w-8 h-8 text-muted-foreground/20 mb-3" />
                     <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t("staff:assignments.empty")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Contact Card */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-primary" /> {t("staff:contact.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-5">
                <div className="flex items-start gap-4">
                   <div className="w-8 h-8 rounded bg-background border border-border/60 shadow-sm flex items-center justify-center shrink-0">
                      <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                   </div>
                   <div className="flex flex-col pt-0.5">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("staff:contact.phoneNumber")}</span>
                      <span className="font-mono text-sm font-bold">{staff?.phone || "—"}</span>
                   </div>
                </div>
                
                {staff?.email && (
                   <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded bg-background border border-border/60 shadow-sm flex items-center justify-center shrink-0">
                         <span className="text-muted-foreground font-black font-mono">@</span>
                      </div>
                      <div className="flex flex-col pt-0.5">
                         <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1">{t("staff:contact.emailAddress")}</span>
                         <span className="font-medium text-sm">{staff.email}</span>
                      </div>
                   </div>
                )}
              </CardContent>
            </Card>

            {/* Compensation */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5 text-primary" /> {t("staff:contract.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:contract.baseSalary")}</span>
                  <span className="font-mono font-bold">{t("common:currency")} {sarToJod(Number(staff?.baseSalary ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:contract.commissionRate")}</span>
                  <Badge variant="outline" className="font-mono text-[10px] font-bold bg-background border-border/60">{staff?.commissionPercent ?? 0}%</Badge>
                </div>
                <div className="flex justify-between items-center border-t border-border/50 pt-4 mt-2">
                  <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:contract.hireDate")}</span>
                  <span className="font-mono text-xs font-semibold">{formatDate(staff?.hireDate)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Salary History */}
            <Card className="shadow-sm border-border/60 bg-card">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-primary" /> {t("staff:payroll.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {salaries && (salaries as any[]).length > 0 ? (
                  <table className="w-full text-sm text-start">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-5 py-3 font-semibold">{t("staff:payroll.period")}</th>
                           <th className="px-5 py-3 font-semibold text-end">{t("staff:payroll.totalOut")}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(salaries as any[]).map((s: any) => (
                          <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                             <td className="px-5 py-3.5 font-mono font-bold text-xs">{s.month}</td>
                             <td className="px-5 py-3.5 text-end font-mono font-bold text-xs text-primary">
                               {t("common:currency")} {sarToJod(Number(s.net)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                ) : (
                  <div className="p-6 text-center">
                     <p className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:payroll.empty")}</p>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      )}
    </div>
  );
}