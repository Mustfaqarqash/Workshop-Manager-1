import { useGetStaff, useGetStaffPerformance, useListWorkOrders, useListSalaries, useUpdateStaff, useCreateStaff, getGetStaffPerformanceQueryKey, getListWorkOrdersQueryKey, getListSalariesQueryKey } from "@workspace/api-client-react";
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
  ArrowLeft, Phone, Wrench, Star, TrendingUp,
  DollarSign, ClipboardList, Edit, Save, X, Activity, User, Briefcase
} from "lucide-react";

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  busy: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  on_leave: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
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
        toast({ title: "Validation Error", description: "Name, phone and password are required", variant: "destructive" });
        return;
      }
      createStaff.mutate({ data: form }, {
        onSuccess: (data: any) => {
          toast({ title: `Profile created: ${data.fullName}` });
          queryClient.invalidateQueries({ queryKey: ["listStaff"] });
          setLocation(`/admin/staff/${data.id}`);
        },
        onError: () => toast({ title: "Failed to create profile", variant: "destructive" }),
      });
    } else {
      updateStaff.mutate({ id: staffId, data: form }, {
        onSuccess: () => {
          toast({ title: "Profile updated successfully" });
          queryClient.invalidateQueries({ queryKey: ["getGetStaff", staffId] });
          setEditing(false);
        },
        onError: () => toast({ title: "Update failed", variant: "destructive" }),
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
      <p className="text-lg font-medium text-foreground">Personnel Not Found</p>
      <Link href="/admin/staff">
        <Button variant="outline" className="mt-4 font-bold tracking-wide">RETURN TO DIRECTORY</Button>
      </Link>
    </div>
  );

  const EditForm = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div>
        <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Full Name *</label>
        <Input value={form.fullName ?? ""} onChange={e => setForm((p: any) => ({ ...p, fullName: e.target.value }))} className="h-9 font-medium bg-background border-border/60 focus-visible:ring-1" />
      </div>
      <div>
        <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Phone *</label>
        <Input value={form.phone ?? ""} onChange={e => setForm((p: any) => ({ ...p, phone: e.target.value }))} className="h-9 font-mono bg-background border-border/60 focus-visible:ring-1" />
      </div>
      <div>
        <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Email</label>
        <Input value={form.email ?? ""} onChange={e => setForm((p: any) => ({ ...p, email: e.target.value }))} className="h-9 font-medium bg-background border-border/60 focus-visible:ring-1" />
      </div>
      {isNew && (
        <div>
          <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">System Password *</label>
          <Input type="password" value={form.password ?? ""} onChange={e => setForm((p: any) => ({ ...p, password: e.target.value }))} className="h-9 font-mono tracking-widest bg-background border-border/60 focus-visible:ring-1" />
        </div>
      )}
      <div className="border-t border-border/50 col-span-1 sm:col-span-2 mt-2 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
         <div>
           <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">System Role</label>
           <select className="w-full h-9 rounded-md border border-border/60 px-3 text-sm font-medium bg-background" value={form.role ?? "mechanic"} onChange={e => setForm((p: any) => ({ ...p, role: e.target.value }))}>
             <option value="mechanic">Mechanic</option>
             <option value="receptionist">Receptionist</option>
             <option value="admin">Administrator</option>
           </select>
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Specialization</label>
           <select className="w-full h-9 rounded-md border border-border/60 px-3 text-sm font-medium bg-background capitalize" value={form.specialization ?? ""} onChange={e => setForm((p: any) => ({ ...p, specialization: e.target.value }))}>
             <option value="">— General —</option>
             {SPECIALIZATION_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
           </select>
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Status</label>
           <select className="w-full h-9 rounded-md border border-border/60 px-3 text-sm font-medium bg-background capitalize" value={form.availability ?? "available"} onChange={e => setForm((p: any) => ({ ...p, availability: e.target.value }))}>
             <option value="available">Available</option>
             <option value="busy">Busy</option>
             <option value="on_leave">On Leave</option>
           </select>
         </div>
      </div>
      
      <div className="border-t border-border/50 col-span-1 sm:col-span-2 mt-2 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
         <div>
           <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Base Salary (SAR)</label>
           <Input type="number" value={form.baseSalary ?? ""} onChange={e => setForm((p: any) => ({ ...p, baseSalary: e.target.value }))} className="h-9 font-mono bg-background border-border/60 focus-visible:ring-1" />
         </div>
         <div>
           <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Commission Rate %</label>
           <Input type="number" value={form.commissionPercent ?? "0"} onChange={e => setForm((p: any) => ({ ...p, commissionPercent: e.target.value }))} className="h-9 font-mono bg-background border-border/60 focus-visible:ring-1" />
         </div>
      </div>
      
      <div className="col-span-1 sm:col-span-2 mt-2 pt-4 border-t border-border/50">
        <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">Internal Notes</label>
        <textarea className="w-full min-h-[80px] rounded-md border border-border/60 px-3 py-2 text-sm bg-background resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" value={form.notes ?? ""} onChange={e => setForm((p: any) => ({ ...p, notes: e.target.value }))} />
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <Link href="/admin/staff">
            <Button variant="ghost" size="sm" className="-ml-3 mb-2 text-muted-foreground font-semibold text-xs tracking-wider">
              <ArrowLeft className="w-4 h-4 mr-1" /> DIRECTORY
            </Button>
          </Link>
          {isNew ? (
            <h1 className="text-4xl font-extrabold tracking-tight">Onboard Personnel</h1>
          ) : (
            <>
              <h1 className="text-4xl font-extrabold tracking-tight">{staff?.fullName}</h1>
              <div className="flex gap-2 mt-3 font-mono text-sm items-center flex-wrap">
                <span className="text-muted-foreground text-xs uppercase tracking-wider font-sans font-semibold">ID:</span>
                <span className="font-bold bg-muted px-2 py-0.5 rounded border border-border/50 text-xs">{staff?.id}</span>
                <span className="mx-1 text-border">|</span>
                <Badge variant="secondary" className="uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 rounded-sm">
                   {staff?.role}
                </Badge>
                {staff?.specialization && (
                   <Badge variant="outline" className="uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 rounded-sm border-border/60">
                     {staff.specialization.replace(/_/g, ' ')}
                   </Badge>
                )}
                <Badge variant="outline" className={`text-[10px] px-2 py-0 uppercase tracking-wider font-bold border ${AVAILABILITY_COLORS[staff?.availability ?? ""] ?? "bg-zinc-100"}`}>
                  {staff?.availability?.replace(/_/g, " ")}
                </Badge>
              </div>
            </>
          )}
        </div>
        
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              {!isNew && (
                <Button size="sm" variant="outline" onClick={() => { setEditing(false); setForm(staff); }} className="font-bold text-xs tracking-wider">
                  CANCEL
                </Button>
              )}
              <Button size="sm" onClick={handleSave} disabled={updateStaff.isPending || createStaff.isPending} className="font-bold text-xs tracking-wider shadow-sm">
                {(updateStaff.isPending || createStaff.isPending) ? "SAVING..." : isNew ? "CREATE PROFILE" : "SAVE DATA"}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(staff); setEditing(true); }} className="font-bold text-xs tracking-wider shadow-sm">
              <Edit className="w-3.5 h-3.5 mr-1.5" /> EDIT FILE
            </Button>
          )}
        </div>
      </div>

      {/* Form view */}
      {editing && (
        <Card className="shadow-sm border-border/60">
          <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" /> Personnel Data File
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <EditForm />
          </CardContent>
        </Card>
      )}

      {/* Dashboard View */}
      {!isNew && !editing && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 space-y-6">
            {/* KPI Cards */}
            {performance && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Jobs Completed", value: (performance as any).ordersCompleted ?? 0 },
                  { label: "Rating Avg", value: (performance as any).avgRating ? `${Number((performance as any).avgRating).toFixed(1)}` : "—", star: true },
                  { label: "Revenue Gen", value: `SAR ${Number((performance as any).revenueGenerated ?? 0).toLocaleString()}`, small: true },
                  { label: "Active Items", value: staff?.activeOrderCount ?? 0, hl: (staff?.activeOrderCount ?? 0) > 0 },
                ].map(({ label, value, star, hl, small }) => (
                  <Card key={label} className={`shadow-none border-border/60 ${hl ? 'border-primary/40 bg-primary/5' : 'bg-muted/30'}`}>
                    <CardContent className="p-4 flex flex-col items-center text-center justify-center h-full">
                      <p className={`text-[9px] uppercase tracking-wider font-bold mb-1 ${hl ? 'text-primary' : 'text-muted-foreground'}`}>{label}</p>
                      <div className="flex items-center gap-1">
                         <p className={`font-extrabold font-mono tracking-tight ${small ? 'text-base' : 'text-2xl'} ${hl ? 'text-foreground' : ''}`}>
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
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-primary" /> Active & Recent Assignments
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {workOrders && (workOrders as any[]).length > 0 ? (
                  <table className="w-full text-sm text-left">
                     <thead className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-4 py-2 font-medium">Order ID</th>
                           <th className="px-4 py-2 font-medium">Vehicle</th>
                           <th className="px-4 py-2 font-medium">Status</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40">
                        {(workOrders as any[]).map((wo: any) => (
                          <tr 
                            key={wo.id}
                            onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                            className="hover:bg-muted/40 cursor-pointer group transition-colors"
                          >
                             <td className="px-4 py-3 font-mono font-bold text-xs group-hover:text-primary transition-colors">{wo.orderNumber}</td>
                             <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                   <span className="font-mono text-xs px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded border border-border/50">
                                     {wo.vehicle?.plate}
                                   </span>
                                   <span className="text-xs text-muted-foreground capitalize">{wo.vehicle?.type}</span>
                                </div>
                             </td>
                             <td className="px-4 py-3">
                               <Badge variant="outline" className={`text-[9px] px-1.5 py-0 uppercase tracking-wider font-bold border ${STATUS_COLORS[wo.status] ?? "bg-zinc-100"}`}>
                                 {wo.status?.replace(/_/g, " ")}
                               </Badge>
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center">
                     <ClipboardList className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                     <p className="text-sm font-medium text-muted-foreground">No recent assignments.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Contact Card */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" /> Contact Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Phone Number</span>
                      <span className="font-mono text-sm font-bold">{staff?.phone || "—"}</span>
                   </div>
                </div>
                
                {staff?.email && (
                   <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50">
                         <span className="text-muted-foreground font-bold font-mono">@</span>
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Email Address</span>
                         <span className="font-medium text-sm">{staff.email}</span>
                      </div>
                   </div>
                )}

              </CardContent>
            </Card>

            {/* Compensation */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" /> Contract Terms
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div className="flex justify-between items-center py-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Base Salary</span>
                  <span className="font-mono font-bold">SAR {Number(staff?.baseSalary ?? 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Commission Rate</span>
                  <Badge variant="outline" className="font-mono text-[10px] font-bold bg-background">{staff?.commissionPercent ?? 0}%</Badge>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-border/50 pt-2 mt-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Hire Date</span>
                  <span className="font-mono text-xs font-semibold">{staff?.hireDate ? new Date(staff.hireDate).toLocaleDateString("en-GB") : "—"}</span>
                </div>
              </CardContent>
            </Card>

            {/* Salary History */}
            <Card className="shadow-sm border-border/60">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" /> Payroll Log
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                {salaries && (salaries as any[]).length > 0 ? (
                  <table className="w-full text-sm text-left">
                     <thead className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold bg-background border-b border-border/50">
                        <tr>
                           <th className="px-3 py-2">Period</th>
                           <th className="px-3 py-2 text-right">Total Out</th>
                           <th className="px-3 py-2 w-10"></th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-border/40 font-mono text-xs">
                        {(salaries as any[]).map((sal: any) => (
                          <tr key={sal.id} className="hover:bg-muted/20 transition-colors">
                             <td className="px-3 py-2.5 font-bold">{sal.month}/{sal.year}</td>
                             <td className="px-3 py-2.5 text-right font-medium">SAR {Number(sal.totalAmount).toLocaleString()}</td>
                             <td className="px-3 py-2.5 text-right">
                                <div className={`w-2 h-2 rounded-full inline-block ${sal.status === 'paid' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
                ) : (
                  <div className="p-6 text-center">
                     <span className="text-xs font-medium text-muted-foreground">No payroll records.</span>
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
