import { useGetStaff, useGetStaffPerformance, useListWorkOrders, useListSalaries, useUpdateStaff, useCreateStaff } from "@workspace/api-client-react";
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
  DollarSign, ClipboardList, Edit, Save, X, Plus,
} from "lucide-react";

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-100 text-emerald-700",
  busy: "bg-amber-100 text-amber-700",
  on_leave: "bg-red-100 text-red-700",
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
    query: { enabled: !isNew && !!staffId },
  });

  const { data: workOrders } = useListWorkOrders(
    { mechanicId: staffId, limit: 8 },
    { query: { enabled: !isNew && !!staffId } }
  );

  const { data: salaries } = useListSalaries(
    { staffId, limit: 6 },
    { query: { enabled: !isNew && !!staffId } }
  );

  const updateStaff = useUpdateStaff();
  const createStaff = useCreateStaff();

  const handleSave = () => {
    if (isNew) {
      if (!form.fullName || !form.phone || !form.password) {
        toast({ title: "Name, phone and password are required", variant: "destructive" });
        return;
      }
      createStaff.mutate({ data: form }, {
        onSuccess: (data: any) => {
          toast({ title: `${data.fullName} added` });
          queryClient.invalidateQueries({ queryKey: ["listStaff"] });
          setLocation(`/admin/staff/${data.id}`);
        },
        onError: () => toast({ title: "Failed to create staff", variant: "destructive" }),
      });
    } else {
      updateStaff.mutate({ id: staffId, data: form }, {
        onSuccess: () => {
          toast({ title: "Staff updated" });
          queryClient.invalidateQueries({ queryKey: ["getStaff", staffId] });
          setEditing(false);
        },
        onError: () => toast({ title: "Failed to update staff", variant: "destructive" }),
      });
    }
  };

  if (!isNew && isLoading) return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-[200px]" />
        <Skeleton className="h-[200px]" />
      </div>
    </div>
  );

  if (!isNew && !staff) return (
    <div className="p-8 text-center text-muted-foreground">Staff member not found</div>
  );

  const s = editing ? form : staff;

  const EditForm = () => (
    <div className="grid grid-cols-2 gap-3">
      {[
        { key: "fullName", label: "Full Name *" },
        { key: "phone", label: "Phone *" },
        { key: "email", label: "Email" },
        { key: "address", label: "Address" },
        { key: "city", label: "City" },
      ].map(({ key, label }) => (
        <div key={key}>
          <label className="text-xs text-muted-foreground">{label}</label>
          <Input value={form[key] ?? ""} onChange={e => setForm((p: any) => ({ ...p, [key]: e.target.value }))} className="mt-0.5" />
        </div>
      ))}
      {isNew && (
        <div>
          <label className="text-xs text-muted-foreground">Password *</label>
          <Input type="password" value={form.password ?? ""} onChange={e => setForm((p: any) => ({ ...p, password: e.target.value }))} className="mt-0.5" />
        </div>
      )}
      <div>
        <label className="text-xs text-muted-foreground">Role</label>
        <select className="mt-0.5 w-full h-9 rounded-md border px-3 text-sm bg-background" value={form.role ?? "mechanic"} onChange={e => setForm((p: any) => ({ ...p, role: e.target.value }))}>
          <option value="mechanic">Mechanic</option>
          <option value="receptionist">Receptionist</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-muted-foreground">Specialization</label>
        <select className="mt-0.5 w-full h-9 rounded-md border px-3 text-sm bg-background" value={form.specialization ?? ""} onChange={e => setForm((p: any) => ({ ...p, specialization: e.target.value }))}>
          <option value="">— None —</option>
          {SPECIALIZATION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      <div>
        <label className="text-xs text-muted-foreground">Availability</label>
        <select className="mt-0.5 w-full h-9 rounded-md border px-3 text-sm bg-background" value={form.availability ?? "available"} onChange={e => setForm((p: any) => ({ ...p, availability: e.target.value }))}>
          <option value="available">Available</option>
          <option value="busy">Busy</option>
          <option value="on_leave">On Leave</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-muted-foreground">Base Salary (SAR)</label>
        <Input type="number" value={form.baseSalary ?? ""} onChange={e => setForm((p: any) => ({ ...p, baseSalary: e.target.value }))} className="mt-0.5" />
      </div>
      <div>
        <label className="text-xs text-muted-foreground">Commission %</label>
        <Input type="number" value={form.commissionPercent ?? "0"} onChange={e => setForm((p: any) => ({ ...p, commissionPercent: e.target.value }))} className="mt-0.5" />
      </div>
      <div className="col-span-2">
        <label className="text-xs text-muted-foreground">Notes</label>
        <textarea className="mt-0.5 w-full min-h-[60px] rounded-md border px-3 py-2 text-sm bg-background resize-none" value={form.notes ?? ""} onChange={e => setForm((p: any) => ({ ...p, notes: e.target.value }))} />
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/admin/staff">
            <Button variant="ghost" className="-ml-3 -mt-1 mb-2 text-muted-foreground">
              <ArrowLeft className="w-4 h-4 mr-1" /> Staff
            </Button>
          </Link>
          {isNew ? (
            <h1 className="text-2xl font-bold tracking-tight">Add New Staff Member</h1>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight">{staff?.fullName}</h1>
              <div className="flex gap-2 mt-1 flex-wrap">
                <Badge variant="outline" className="capitalize">{staff?.staffId}</Badge>
                <Badge variant="outline" className="capitalize">{staff?.role}</Badge>
                {staff?.specialization && <Badge variant="outline" className="capitalize">{staff.specialization}</Badge>}
                <Badge variant="outline" className={AVAILABILITY_COLORS[staff?.availability ?? ""] ?? ""}>
                  {staff?.availability?.replace(/_/g, " ")}
                </Badge>
              </div>
            </>
          )}
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button size="sm" onClick={handleSave} disabled={updateStaff.isPending || createStaff.isPending}>
                <Save className="w-4 h-4 mr-1" />
                {(updateStaff.isPending || createStaff.isPending) ? "Saving..." : isNew ? "Create" : "Save"}
              </Button>
              {!isNew && (
                <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setForm(staff); }}>
                  <X className="w-4 h-4" />
                </Button>
              )}
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(staff); setEditing(true); }}>
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Form (new or editing) */}
      {editing && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Staff Information</CardTitle>
          </CardHeader>
          <CardContent>
            <EditForm />
          </CardContent>
        </Card>
      )}

      {/* View mode — performance and summary */}
      {!isNew && !editing && (
        <>
          {/* KPIs */}
          {performance && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Orders Completed", value: (performance as any).ordersCompleted ?? 0 },
                { label: "Rating", value: (performance as any).avgRating ? `${Number((performance as any).avgRating).toFixed(1)} / 5` : "—" },
                { label: "Revenue Generated", value: `SAR ${Number((performance as any).revenueGenerated ?? 0).toLocaleString()}` },
                { label: "Active Orders", value: staff?.activeOrderCount ?? 0 },
              ].map(({ label, value }) => (
                <Card key={label} className="bg-muted/30">
                  <CardContent className="pt-4 pb-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-semibold mt-0.5">{value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Contact + Pay */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Contact Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span>{staff?.phone}</span>
                </div>
                {staff?.email && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground w-4 text-center">@</span>
                    <span>{staff.email}</span>
                  </div>
                )}
                {staff?.notes && (
                  <div className="border-t pt-2 mt-2">
                    <p className="text-xs text-muted-foreground mb-1">Notes</p>
                    <p className="text-sm leading-relaxed">{staff.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" /> Compensation
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Base Salary</span>
                  <span className="font-medium">SAR {Number(staff?.baseSalary ?? 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Commission</span>
                  <span>{staff?.commissionPercent ?? 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Hire Date</span>
                  <span>{staff?.hireDate ? new Date(staff.hireDate).toLocaleDateString("en-GB") : "—"}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders */}
          {workOrders && (workOrders as any[]).length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-muted-foreground" /> Recent Assignments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(workOrders as any[]).map((wo: any) => (
                    <button
                      key={wo.id}
                      className="w-full text-left border rounded-md px-4 py-3 hover:bg-muted/50 hover:border-primary/30 transition-colors"
                      onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm font-mono">{wo.orderNumber}</p>
                          <p className="text-xs text-muted-foreground">{wo.vehicle?.plate} · {wo.vehicle?.type}</p>
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">{wo.status?.replace(/_/g, " ")}</Badge>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Salary History */}
          {salaries && (salaries as any[]).length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-muted-foreground" /> Salary History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-1.5 text-muted-foreground font-medium text-xs">Period</th>
                      <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Base</th>
                      <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Bonus</th>
                      <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Total</th>
                      <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(salaries as any[]).map((sal: any) => (
                      <tr key={sal.id} className="border-b last:border-0">
                        <td className="py-2">{sal.month}/{sal.year}</td>
                        <td className="text-right py-2">SAR {Number(sal.baseSalary).toLocaleString()}</td>
                        <td className="text-right py-2">SAR {Number(sal.bonus ?? 0).toLocaleString()}</td>
                        <td className="text-right py-2 font-medium">SAR {Number(sal.totalAmount).toLocaleString()}</td>
                        <td className="text-right py-2">
                          <Badge variant="outline" className={`text-xs capitalize ${sal.status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                            {sal.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
