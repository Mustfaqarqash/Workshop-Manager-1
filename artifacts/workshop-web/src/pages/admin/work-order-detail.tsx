import { useParams, Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetWorkOrder,
  useUpdateWorkOrderStatus,
  useListWorkOrderParts,
  useCustomerApproveWorkOrder,
  useListInspections,
  getGetWorkOrderQueryKey,
  getListWorkOrderPartsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Car,
  User,
  Wrench,
  CheckCircle2,
  Circle,
  XCircle,
  Clock,
  Tag,
  Package,
} from "lucide-react";

const STATUS_FLOW = [
  "new", "under_inspection", "awaiting_approval", "in_repair",
  "ready_for_testing", "ready_for_delivery", "delivered"
];

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  under_inspection: "Inspection",
  awaiting_approval: "Awaiting Approval",
  in_repair: "In Repair",
  ready_for_testing: "Testing",
  ready_for_delivery: "Ready",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-gray-100 text-gray-700 border-gray-200",
  under_inspection: "bg-blue-100 text-blue-700 border-blue-200",
  awaiting_approval: "bg-amber-100 text-amber-700 border-amber-200",
  in_repair: "bg-indigo-100 text-indigo-700 border-indigo-200",
  ready_for_testing: "bg-teal-100 text-teal-700 border-teal-200",
  ready_for_delivery: "bg-green-100 text-green-700 border-green-200",
  delivered: "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const PRIORITY_COLORS: Record<string, string> = {
  normal: "bg-gray-100 text-gray-700",
  urgent: "bg-orange-100 text-orange-700",
  vip: "bg-purple-100 text-purple-700",
};

const NEXT_STATUS: Record<string, string> = {
  new: "under_inspection",
  under_inspection: "awaiting_approval",
  awaiting_approval: "in_repair",
  in_repair: "ready_for_testing",
  ready_for_testing: "ready_for_delivery",
  ready_for_delivery: "delivered",
};

const NEXT_STATUS_LABEL: Record<string, string> = {
  new: "Start Inspection",
  under_inspection: "Send for Approval",
  awaiting_approval: "Begin Repair",
  in_repair: "Mark Ready for Testing",
  ready_for_testing: "Mark Ready for Delivery",
  ready_for_delivery: "Mark Delivered",
};

export default function WorkOrderDetail() {
  const { id } = useParams();
  const workOrderId = parseInt(id || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: wo, isLoading } = useGetWorkOrder(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getGetWorkOrderQueryKey(workOrderId) },
  });
  const { data: parts } = useListWorkOrderParts(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getListWorkOrderPartsQueryKey(workOrderId) },
  });
  const { data: inspections } = useListInspections(
    { workOrderId },
    { query: { enabled: !!workOrderId } }
  );

  const updateStatus = useUpdateWorkOrderStatus();
  const approveOrder = useCustomerApproveWorkOrder();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetWorkOrderQueryKey(workOrderId) });
    queryClient.invalidateQueries({ queryKey: ["listWorkOrders"] });
  };

  const handleStatusAdvance = () => {
    if (!wo) return;
    const next = NEXT_STATUS[wo.status];
    if (!next) return;
    updateStatus.mutate({ id: workOrderId, data: { status: next as any } }, {
      onSuccess: () => { toast({ title: `Status updated to ${STATUS_LABELS[next]}` }); invalidate(); },
      onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
    });
  };

  const handleCancel = () => {
    updateStatus.mutate({ id: workOrderId, data: { status: "cancelled" as any } }, {
      onSuccess: () => { toast({ title: "Work order cancelled" }); invalidate(); },
      onError: () => toast({ title: "Failed to cancel", variant: "destructive" }),
    });
  };

  const handleApproval = (approved: boolean) => {
    approveOrder.mutate({ id: workOrderId, data: { approved, rejectionReason: "" } as any }, {
      onSuccess: () => {
        toast({ title: approved ? "Approved — moving to repair" : "Rejected — order cancelled" });
        invalidate();
      },
      onError: () => toast({ title: "Failed to update approval", variant: "destructive" }),
    });
  };

  if (isLoading) return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-[200px] w-full" />
      <div className="grid grid-cols-2 gap-6">
        <Skeleton className="h-[160px]" />
        <Skeleton className="h-[160px]" />
      </div>
    </div>
  );

  if (!wo) return (
    <div className="p-8 text-center">
      <p className="text-muted-foreground">Work order not found</p>
      <Link href="/admin/work-orders">
        <Button variant="outline" className="mt-4">Back to list</Button>
      </Link>
    </div>
  );

  const statusIdx = STATUS_FLOW.indexOf(wo.status);
  const nextStatus = NEXT_STATUS[wo.status];
  const isCancelled = wo.status === "cancelled";
  const isDelivered = wo.status === "delivered";

  const inspection = (inspections as any[])?.[0];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/admin/work-orders">
            <Button variant="ghost" className="-ml-3 -mt-1 mb-2 text-muted-foreground">
              <ArrowLeft className="w-4 h-4 mr-1" /> Work Orders
            </Button>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight font-mono">{wo.orderNumber}</h1>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Badge className={STATUS_COLORS[wo.status]} variant="outline">
              {STATUS_LABELS[wo.status] ?? wo.status}
            </Badge>
            <Badge className={PRIORITY_COLORS[wo.priority as string] ?? ""} variant="outline">
              {(wo.priority as string)?.toUpperCase()}
            </Badge>
            {wo.paymentStatus && (
              <Badge variant="outline" className={wo.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}>
                Payment: {wo.paymentStatus}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          {nextStatus && !isCancelled && !isDelivered && wo.status !== "awaiting_approval" && (
            <Button onClick={handleStatusAdvance} disabled={updateStatus.isPending} size="sm">
              {NEXT_STATUS_LABEL[wo.status]}
            </Button>
          )}
          {!isCancelled && !isDelivered && (
            <Button onClick={handleCancel} variant="destructive" size="sm" disabled={updateStatus.isPending}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-0 overflow-x-auto">
            {STATUS_FLOW.map((s, i) => {
              const done = isCancelled ? false : statusIdx > i;
              const active = !isCancelled && statusIdx === i;
              const future = !done && !active;
              return (
                <div key={s} className="flex items-center flex-1 min-w-0">
                  <div className="flex flex-col items-center min-w-[60px]">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                      done ? "bg-primary text-primary-foreground" :
                      active ? "bg-primary/20 ring-2 ring-primary" :
                      "bg-muted"
                    }`}>
                      {done ? <CheckCircle2 className="w-4 h-4" /> :
                       active ? <Circle className="w-3 h-3 fill-primary text-primary" /> :
                       <Circle className="w-3 h-3 text-muted-foreground" />}
                    </div>
                    <span className={`text-[10px] mt-1 text-center leading-tight ${active ? "font-semibold text-primary" : future ? "text-muted-foreground" : "text-foreground"}`}>
                      {STATUS_LABELS[s]}
                    </span>
                  </div>
                  {i < STATUS_FLOW.length - 1 && (
                    <div className={`h-0.5 flex-1 mx-1 ${done ? "bg-primary" : "bg-muted"}`} />
                  )}
                </div>
              );
            })}
            {isCancelled && (
              <div className="ml-4 flex items-center gap-1 text-destructive text-sm font-medium">
                <XCircle className="w-4 h-4" /> Cancelled
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Customer Approval Banner */}
      {wo.status === "awaiting_approval" && wo.customerApprovalStatus === "pending" && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="font-semibold text-amber-800">Awaiting Customer Approval</p>
                <p className="text-sm text-amber-700">
                  Estimated cost: {wo.estimatedCost ? `SAR ${Number(wo.estimatedCost).toLocaleString()}` : "Not set"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleApproval(true)} disabled={approveOrder.isPending}>
                  Approve
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleApproval(false)} disabled={approveOrder.isPending}>
                  Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Car className="w-4 h-4 text-muted-foreground" /> Vehicle
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plate</span>
              <span className="font-medium">{(wo as any).vehicle?.plate ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="capitalize">{(wo as any).vehicle?.type ?? "—"} {(wo as any).vehicle?.subModel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Year</span>
              <span>{(wo as any).vehicle?.year ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mileage</span>
              <span>{(wo as any).vehicle?.currentMileage?.toLocaleString() ?? "—"} km</span>
            </div>
            {(wo as any).vehicle?.vin && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">VIN</span>
                <span className="font-mono text-xs">{(wo as any).vehicle.vin}</span>
              </div>
            )}
            <Link href={`/admin/vehicles/${(wo as any).vehicle?.id}`}>
              <span className="text-primary text-xs hover:underline cursor-pointer">View vehicle profile</span>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" /> Customer
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{(wo as any).customer?.fullName ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span>{(wo as any).customer?.phone ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="capitalize">{(wo as any).customer?.customerType ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer ID</span>
              <span className="font-mono text-xs">{(wo as any).customer?.customerId ?? "—"}</span>
            </div>
            <Link href={`/admin/customers/${(wo as any).customer?.id}`}>
              <span className="text-primary text-xs hover:underline cursor-pointer">View customer profile</span>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Complaint and Notes */}
      {(wo.customerComplaint || wo.receptionNotes) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wo.customerComplaint && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Customer Complaint</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{wo.customerComplaint}</p>
              </CardContent>
            </Card>
          )}
          {wo.receptionNotes && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Reception Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{wo.receptionNotes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Service Types */}
      {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" /> Service Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(wo.serviceTypes as string[]).map(s => (
                <Badge key={s} variant="outline" className="capitalize text-xs">
                  {s.replace(/_/g, " ")}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cost Breakdown */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Wrench className="w-4 h-4 text-muted-foreground" /> Cost Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            {[
              { label: "Labor", value: wo.laborCost },
              { label: "Parts", value: wo.partsCost },
              { label: "Estimated Total", value: wo.estimatedCost, bold: true },
              { label: "Actual Total", value: wo.actualCost, bold: true, highlight: true },
            ].map(({ label, value, bold, highlight }) => (
              <div key={label} className={`flex justify-between ${highlight ? "border-t pt-2" : ""}`}>
                <span className={bold ? "font-medium" : "text-muted-foreground"}>{label}</span>
                <span className={`font-${bold ? "semibold" : "normal"} ${highlight && value ? "text-primary" : ""}`}>
                  {value ? `SAR ${Number(value).toLocaleString()}` : "—"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Inspection Report */}
      {inspection && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Inspection Report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {inspection.diagnosisNotes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Diagnosis Notes</p>
                <p className="text-sm leading-relaxed">{inspection.diagnosisNotes}</p>
              </div>
            )}
            {inspection.repairNotes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Repair Notes</p>
                <p className="text-sm leading-relaxed">{inspection.repairNotes}</p>
              </div>
            )}
            {inspection.checklist && Object.keys(inspection.checklist).length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2">Checklist</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {Object.entries(inspection.checklist as Record<string, string>).map(([item, status]) => (
                    <div
                      key={item}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-[11px] ${
                        status === "ok" ? "bg-emerald-50 text-emerald-700" :
                        status === "attention" ? "bg-amber-50 text-amber-700" :
                        "bg-red-50 text-red-700"
                      }`}
                    >
                      <span className="capitalize">{item.replace(/_/g, " ")}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Link href={`/mechanic/tasks/${workOrderId}`}>
              <span className="text-primary text-xs hover:underline cursor-pointer">View full inspection / update checklist</span>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Parts Used */}
      {parts && (parts as any[]).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Package className="w-4 h-4 text-muted-foreground" /> Parts Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-1.5 text-muted-foreground font-medium text-xs">Part</th>
                  <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Qty</th>
                  <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Unit Price</th>
                  <th className="text-right py-1.5 text-muted-foreground font-medium text-xs">Total</th>
                </tr>
              </thead>
              <tbody>
                {(parts as any[]).map((p: any) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-2">
                      <p className="font-medium">{p.part?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{p.part?.partNumber}</p>
                    </td>
                    <td className="text-right py-2">{p.quantity}</td>
                    <td className="text-right py-2">SAR {Number(p.unitPrice).toLocaleString()}</td>
                    <td className="text-right py-2 font-medium">SAR {(p.quantity * Number(p.unitPrice)).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Timestamps */}
      <div className="flex gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Created: {new Date(wo.createdAt as string).toLocaleString("en-GB")}
        </div>
        {wo.deliveredAt && (
          <div className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            Delivered: {new Date(wo.deliveredAt as string).toLocaleString("en-GB")}
          </div>
        )}
      </div>
    </div>
  );
}
