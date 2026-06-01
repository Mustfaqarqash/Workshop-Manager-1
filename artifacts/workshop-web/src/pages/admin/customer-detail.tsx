import { useGetCustomer, useGetCustomerSummary, useListVehicles, useListWorkOrders, useUpdateCustomer } from "@workspace/api-client-react";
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
  ArrowLeft, Phone, MapPin, Building2, Car, ClipboardList,
  TrendingUp, Edit, Save, X,
} from "lucide-react";

export default function CustomerDetail() {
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
    query: { enabled: !isNew && !!customerId },
  });
  const { data: vehicles } = useListVehicles(
    { customerId, limit: 20 },
    { query: { enabled: !isNew && !!customerId } }
  );
  const { data: workOrders } = useListWorkOrders(
    { customerId, limit: 10 },
    { query: { enabled: !isNew && !!customerId } }
  );

  const updateCustomer = useUpdateCustomer();

  const handleSave = () => {
    updateCustomer.mutate({ id: customerId, data: form }, {
      onSuccess: () => {
        toast({ title: "Customer updated" });
        queryClient.invalidateQueries({ queryKey: ["getCustomer", customerId] });
        setEditing(false);
      },
      onError: () => toast({ title: "Failed to update customer", variant: "destructive" }),
    });
  };

  if (isNew) {
    return (
      <div className="p-8 text-muted-foreground">
        Use the Intake Wizard to create new customers.{" "}
        <button className="text-primary hover:underline" onClick={() => setLocation("/admin/intake")}>Go to intake</button>
      </div>
    );
  }

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-[160px]" />
        <Skeleton className="h-[160px]" />
      </div>
    </div>
  );

  if (!customer) return (
    <div className="p-8 text-center text-muted-foreground">Customer not found</div>
  );

  const c = editing ? form : customer;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/admin/customers">
            <Button variant="ghost" className="-ml-3 -mt-1 mb-2 text-muted-foreground">
              <ArrowLeft className="w-4 h-4 mr-1" /> Customers
            </Button>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{customer.fullName}</h1>
          <div className="flex gap-2 mt-1">
            <Badge variant="outline" className="capitalize">{customer.customerId}</Badge>
            <Badge variant="outline" className="capitalize">{customer.customerType}</Badge>
            {customer.isActive ? (
              <Badge variant="outline" className="bg-emerald-100 text-emerald-700">Active</Badge>
            ) : (
              <Badge variant="outline" className="bg-red-100 text-red-700">Inactive</Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button size="sm" onClick={handleSave} disabled={updateCustomer.isPending}>
                <Save className="w-4 h-4 mr-1" />
                {updateCustomer.isPending ? "Saving..." : "Save"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setForm(customer); }}>
                <X className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setForm(customer); setEditing(true); }}>
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Total Orders", value: (summary as any).totalOrders ?? 0 },
            { label: "Total Spent", value: `SAR ${Number((summary as any).totalSpent ?? 0).toLocaleString()}` },
            { label: "Vehicles", value: (summary as any).vehicleCount ?? 0 },
            { label: "Last Visit", value: (summary as any).lastVisit ? new Date((summary as any).lastVisit).toLocaleDateString("en-GB") : "—" },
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

      {/* Contact Info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          {editing ? (
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "fullName", label: "Full Name" },
                { key: "phone", label: "Phone" },
                { key: "email", label: "Email" },
                { key: "address", label: "Address" },
                { key: "city", label: "City" },
                { key: "companyName", label: "Company Name" },
                { key: "taxNumber", label: "Tax Number" },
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
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>{customer.phone || "—"}</span>
              </div>
              {customer.email && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground w-4 text-center">@</span>
                  <span>{customer.email}</span>
                </div>
              )}
              {(customer.address || customer.city) && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>{[customer.address, customer.city].filter(Boolean).join(", ")}</span>
                </div>
              )}
              {customer.companyName && (
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>{customer.companyName}</span>
                  {customer.taxNumber && <span className="text-muted-foreground text-xs">· VAT: {customer.taxNumber}</span>}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Vehicles */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Car className="w-4 h-4 text-muted-foreground" /> Registered Vehicles
            </CardTitle>
            <Button size="sm" variant="outline" onClick={() => setLocation("/admin/intake")}>
              Add Vehicle
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {vehicles?.length === 0 ? (
            <p className="text-sm text-muted-foreground">No vehicles registered</p>
          ) : (
            <div className="space-y-2">
              {vehicles?.map((v: any) => (
                <button
                  key={v.id}
                  className="w-full text-left border rounded-md px-4 py-3 hover:bg-muted/50 hover:border-primary/30 transition-colors"
                  onClick={() => setLocation(`/admin/vehicles/${v.id}`)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-sm">{v.plate}</p>
                      <p className="text-xs text-muted-foreground capitalize">{v.type} {v.subModel} · {v.year} · {v.color}</p>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">{v.vehicleId}</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Work Orders */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-muted-foreground" /> Recent Work Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          {workOrders?.length === 0 ? (
            <p className="text-sm text-muted-foreground">No work orders yet</p>
          ) : (
            <div className="space-y-2">
              {workOrders?.map((wo: any) => (
                <button
                  key={wo.id}
                  className="w-full text-left border rounded-md px-4 py-3 hover:bg-muted/50 hover:border-primary/30 transition-colors"
                  onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-sm font-mono">{wo.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{wo.vehicle?.plate} · {wo.serviceTypes?.join(", ") || "—"}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="text-xs capitalize mb-1">{wo.status?.replace(/_/g, " ")}</Badge>
                      {wo.actualCost && <p className="text-xs text-muted-foreground">SAR {Number(wo.actualCost).toLocaleString()}</p>}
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
