import { useParams, Link } from "wouter";
import {
  useGetWorkOrder,
  useListWorkOrderParts,
  useListInspections,
  getGetWorkOrderQueryKey,
  getListWorkOrderPartsQueryKey,
  getListInspectionsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Printer, Wrench } from "lucide-react";

const VAT_RATE = 0.15;

function fmt(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === "") return "0.00";
  return Number(val).toLocaleString("en-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  under_inspection: "Under Inspection",
  awaiting_approval: "Awaiting Approval",
  in_repair: "In Repair",
  ready_for_testing: "Ready for Testing",
  ready_for_delivery: "Ready for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function Invoice() {
  const { id } = useParams();
  const workOrderId = parseInt(id || "0", 10);

  const { data: wo, isLoading } = useGetWorkOrder(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getGetWorkOrderQueryKey(workOrderId) },
  });
  const { data: parts } = useListWorkOrderParts(workOrderId, {
    query: { enabled: !!workOrderId, queryKey: getListWorkOrderPartsQueryKey(workOrderId) },
  });
  const { data: inspections } = useListInspections(
    { workOrderId },
    { query: { enabled: !!workOrderId, queryKey: getListInspectionsQueryKey({ workOrderId }) } }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white p-12 max-w-[900px] mx-auto space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!wo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Wrench className="w-10 h-10 text-zinc-300" />
        <p className="font-medium text-zinc-500">Work order not found</p>
        <Link href="/admin/work-orders">
          <Button variant="outline" size="sm">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const customer = (wo as any).customer;
  const vehicle = (wo as any).vehicle;
  const inspection = (inspections as any[])?.[0];
  const partsList = (parts as any[]) ?? [];

  const laborCost = Number(wo.laborCost ?? 0);
  const partsCost = partsList.reduce((sum: number, p: any) => sum + p.quantity * Number(p.unitPrice), 0);
  const subtotal = laborCost + partsCost;
  const vat = subtotal * VAT_RATE;
  const total = subtotal + vat;

  const invoiceDate = new Date(wo.createdAt as string);
  const deliveryDate = wo.actualDelivery ? new Date(wo.actualDelivery) : wo.estimatedDelivery ? new Date(wo.estimatedDelivery) : null;

  return (
    <>
      {/* Print-only styles injected inline so they work without extra CSS files */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .invoice-page { box-shadow: none !important; }
        }
        @media screen {
          .print-bg { background: #f4f4f5; min-height: 100vh; padding: 2rem 1rem; }
        }
        @media print {
          .print-bg { background: white; padding: 0; }
        }
      `}</style>

      <div className="print-bg">
        {/* Toolbar — hidden on print */}
        <div className="no-print max-w-[900px] mx-auto mb-4 flex items-center justify-between gap-3">
          <Link href={`/admin/work-orders/${wo.id}`}>
            <Button variant="outline" size="sm" className="font-bold text-xs tracking-wide">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> BACK TO ORDER
            </Button>
          </Link>
          <Button
            size="sm"
            className="font-bold text-xs tracking-wide shadow-sm"
            onClick={() => window.print()}
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" /> PRINT / SAVE PDF
          </Button>
        </div>

        {/* Invoice Document */}
        <div className="invoice-page max-w-[900px] mx-auto bg-white shadow-lg rounded-lg overflow-hidden">

          {/* Header Band */}
          <div className="bg-zinc-900 text-white px-10 py-8 flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 bg-orange-500 rounded flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight leading-none">WorkshopOS</h1>
                  <p className="text-orange-400 text-[11px] font-bold tracking-widest uppercase mt-0.5">
                    Mercedes-Benz Diesel Specialist
                  </p>
                </div>
              </div>
              <div className="mt-3 text-zinc-400 text-xs space-y-0.5 font-mono">
                <p>Vito · Sprinter · Atego</p>
                <p>VAT Registration: 300000000000003</p>
                <p>Tel: +966 50 000 0000</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-3xl font-extrabold tracking-tight text-white">TAX INVOICE</p>
              <p className="text-orange-400 font-mono font-bold text-lg mt-1">{wo.orderNumber}</p>
              <div className="mt-3 text-xs text-zinc-400 font-mono space-y-0.5">
                <p>Date: {invoiceDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
                {deliveryDate && (
                  <p>Delivery: {deliveryDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
                )}
                <p className="mt-1">
                  Status:{" "}
                  <span className={`font-bold uppercase ${wo.status === "delivered" || wo.status === "ready_for_delivery" ? "text-emerald-400" : "text-amber-400"}`}>
                    {STATUS_LABEL[wo.status] ?? wo.status}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Bill To + Vehicle */}
          <div className="grid grid-cols-2 gap-0 border-b border-zinc-200">
            {/* Customer */}
            <div className="px-10 py-6 border-r border-zinc-200">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">Bill To</p>
              <p className="font-extrabold text-zinc-900 text-base leading-tight">{customer?.fullName ?? "—"}</p>
              {customer?.companyName && (
                <p className="text-sm text-zinc-600 font-medium mt-0.5">{customer.companyName}</p>
              )}
              <div className="mt-2 text-sm text-zinc-600 space-y-0.5 font-mono">
                <p>{customer?.phone ?? "—"}</p>
                {customer?.address && <p>{customer.address}{customer.city ? `, ${customer.city}` : ""}</p>}
                {customer?.taxNumber && (
                  <p className="text-xs text-zinc-400 mt-1">Tax No: {customer.taxNumber}</p>
                )}
              </div>
              {customer?.customerId && (
                <p className="text-[10px] text-zinc-400 font-mono mt-2">Customer ID: {customer.customerId}</p>
              )}
            </div>

            {/* Vehicle */}
            <div className="px-10 py-6">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">Vehicle</p>
              <p className="font-extrabold text-zinc-900 text-base capitalize leading-tight">
                Mercedes-Benz {vehicle?.type ?? ""} {vehicle?.subModel ?? ""}
              </p>
              <p className="text-sm text-zinc-500 font-medium mt-0.5">{vehicle?.year}</p>
              <div className="mt-2 space-y-1">
                <div className="inline-flex bg-zinc-100 border border-zinc-300 px-4 py-1 rounded items-center">
                  <span className="font-mono font-extrabold text-zinc-900 tracking-widest text-sm">{vehicle?.plate ?? "—"}</span>
                </div>
                <div className="text-xs text-zinc-500 font-mono space-y-0.5 mt-2">
                  {vehicle?.vin && <p>VIN: {vehicle.vin}</p>}
                  {vehicle?.engineNumber && <p>Engine: {vehicle.engineNumber}</p>}
                  {vehicle?.currentMileage && <p>Mileage: {vehicle.currentMileage.toLocaleString()} KM</p>}
                  <p>Gearbox: {vehicle?.gearboxType ?? "—"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Complaint / Services */}
          {(wo.customerComplaint || (wo.serviceTypes && (wo.serviceTypes as string[]).length > 0)) && (
            <div className="px-10 py-5 border-b border-zinc-200 bg-zinc-50">
              {wo.customerComplaint && (
                <div className="mb-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">Customer Complaint: </span>
                  <span className="text-sm text-zinc-700">{wo.customerComplaint}</span>
                </div>
              )}
              {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 shrink-0">Services:</span>
                  {(wo.serviceTypes as string[]).map((s) => (
                    <span key={s} className="bg-orange-100 text-orange-800 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded border border-orange-200">
                      {s.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Diagnosis / Repair Notes */}
          {inspection && (inspection.diagnosisNotes || inspection.repairNotes) && (
            <div className="px-10 py-5 border-b border-zinc-200 grid grid-cols-2 gap-6">
              {inspection.diagnosisNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1.5">Technician Diagnosis</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">{inspection.diagnosisNotes}</p>
                </div>
              )}
              {inspection.repairNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1.5">Work Performed</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">{inspection.repairNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Line Items Table */}
          <div className="px-10 py-6 border-b border-zinc-200">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">Invoice Line Items</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-zinc-900 text-white">
                  <th className="text-left px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold rounded-tl">Description</th>
                  <th className="text-left px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold hidden sm:table-cell">Part No.</th>
                  <th className="text-center px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold w-16">Qty</th>
                  <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold">Unit (SAR)</th>
                  <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold rounded-tr">Total (SAR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono text-xs">
                {/* Labor row */}
                {laborCost > 0 && (
                  <tr className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-bold text-zinc-900 font-sans text-sm">Labor Charges</p>
                        <p className="text-zinc-500 text-[10px] font-sans mt-0.5">
                          Assigned: {wo.mechanics && wo.mechanics.length > 0 ? wo.mechanics.map((m: any) => m.fullName).join(", ") : "Workshop Team"}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-400 hidden sm:table-cell">—</td>
                    <td className="px-4 py-3 text-center text-zinc-600">1</td>
                    <td className="px-4 py-3 text-right">{fmt(laborCost)}</td>
                    <td className="px-4 py-3 text-right font-bold text-zinc-900">{fmt(laborCost)}</td>
                  </tr>
                )}

                {/* Parts rows */}
                {partsList.map((p: any) => {
                  const lineTotal = p.quantity * Number(p.unitPrice);
                  return (
                    <tr key={p.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-zinc-900 font-sans text-sm">{p.part?.name ?? "Unknown Part"}</p>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 hidden sm:table-cell">{p.part?.partNumber ?? "—"}</td>
                      <td className="px-4 py-3 text-center font-bold text-zinc-700">{p.quantity}</td>
                      <td className="px-4 py-3 text-right">{fmt(p.unitPrice)}</td>
                      <td className="px-4 py-3 text-right font-bold text-zinc-900">{fmt(lineTotal)}</td>
                    </tr>
                  );
                })}

                {laborCost === 0 && partsList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-zinc-400 text-xs">
                      No line items recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Cost Summary */}
          <div className="px-10 py-6 border-b border-zinc-200">
            <div className="ml-auto max-w-xs space-y-2">
              <div className="flex justify-between text-sm text-zinc-600">
                <span className="font-medium">Labor</span>
                <span className="font-mono">SAR {fmt(laborCost)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-600">
                <span className="font-medium">Parts</span>
                <span className="font-mono">SAR {fmt(partsCost)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-600 border-t border-zinc-200 pt-2 mt-2">
                <span className="font-semibold">Subtotal</span>
                <span className="font-mono font-semibold">SAR {fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-500">
                <span>VAT (15%)</span>
                <span className="font-mono">SAR {fmt(vat)}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-900 text-white rounded-md px-4 py-3 mt-2">
                <span className="font-extrabold uppercase tracking-wider text-sm">Total Due</span>
                <span className="font-mono font-extrabold text-xl text-orange-400">SAR {fmt(total)}</span>
              </div>

              {/* Payment status */}
              {wo.paymentStatus && (
                <div className="flex justify-between items-center text-xs mt-2 pt-2 border-t border-zinc-200">
                  <span className="text-zinc-500 font-medium">Payment Status</span>
                  <span className={`font-bold uppercase tracking-wide px-2.5 py-1 rounded text-[10px] ${
                    wo.paymentStatus === "paid"
                      ? "bg-emerald-100 text-emerald-700"
                      : wo.paymentStatus === "partial"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {wo.paymentStatus}
                  </span>
                </div>
              )}
              {wo.paymentMethod && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">Payment Method</span>
                  <span className="font-mono font-semibold text-zinc-700 capitalize">{wo.paymentMethod.replace(/_/g, " ")}</span>
                </div>
              )}
            </div>
          </div>

          {/* Signatures */}
          <div className="px-10 py-8 border-b border-zinc-200 grid grid-cols-3 gap-8">
            {[
              { label: "Prepared By", sub: "Workshop" },
              { label: "Received By", sub: customer?.fullName ?? "Customer" },
              { label: "Authorized By", sub: "Management" },
            ].map(({ label, sub }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <div className="w-full border-b-2 border-zinc-300 h-12" />
                <div className="text-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-500">{label}</p>
                  <p className="text-xs text-zinc-400 font-mono mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-10 py-5 bg-zinc-50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="space-y-0.5 text-center sm:text-left">
              <p className="font-bold text-zinc-500">Terms & Conditions</p>
              <p>Payment is due upon delivery. All parts carry a 90-day warranty.</p>
              <p>Disputes must be raised within 7 days of invoice issuance.</p>
            </div>
            <div className="text-center sm:text-right space-y-0.5 font-mono">
              <p className="font-bold text-zinc-500">WorkshopOS</p>
              <p>Generated: {new Date().toLocaleDateString("en-GB")}</p>
              <p className="text-[10px]">Invoice Ref: {wo.orderNumber}</p>
            </div>
          </div>
        </div>

        {/* Bottom toolbar spacer for screen */}
        <div className="no-print h-12" />
      </div>
    </>
  );
}
