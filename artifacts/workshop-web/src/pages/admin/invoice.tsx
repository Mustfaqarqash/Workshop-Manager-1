import { useParams, Link } from "wouter";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { sarToJod } from "@/lib/currency";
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
  if (val === null || val === undefined || val === "") return "0.000";
  return sarToJod(Number(val)).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

export default function Invoice() {
  const { t } = useTranslation(["invoice", "common"]);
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
        <p className="font-medium text-zinc-500">{t("invoice:notFound")}</p>
        <Link href="/admin/work-orders">
          <Button variant="outline" size="sm">{t("invoice:backToOrders")}</Button>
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
              <ArrowLeft className="w-3.5 h-3.5 me-1.5 rtl-mirror" /> {t("invoice:toolbar.backToOrder")}
            </Button>
          </Link>
          <Button
            size="sm"
            className="font-bold text-xs tracking-wide shadow-sm"
            onClick={() => window.print()}
          >
            <Printer className="w-3.5 h-3.5 me-1.5" /> {t("invoice:toolbar.print")}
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
                  <h1 className="text-xl font-extrabold tracking-tight leading-none">{t("common:appName")}</h1>
                  <p className="text-orange-400 text-[11px] font-bold tracking-widest uppercase mt-0.5">
                    {t("invoice:header.specialist")}
                  </p>
                </div>
              </div>
              <div className="mt-3 text-zinc-400 text-xs space-y-0.5 font-mono">
                <p>Vito · Sprinter · Atego</p>
                <p>{t("invoice:header.vatRegistration")}: 300000000000003</p>
                <p>{t("invoice:header.tel")}: +966 50 000 0000</p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <p className="text-3xl font-extrabold tracking-tight text-white">{t("invoice:header.taxInvoice")}</p>
              <p className="text-orange-400 font-mono font-bold text-lg mt-1">{wo.orderNumber}</p>
              <div className="mt-3 text-xs text-zinc-400 font-mono space-y-0.5">
                <p>{t("invoice:header.date")}: {formatDate(invoiceDate, { day: "2-digit", month: "short", year: "numeric" })}</p>
                {deliveryDate && (
                  <p>{t("invoice:header.delivery")}: {formatDate(deliveryDate, { day: "2-digit", month: "short", year: "numeric" })}</p>
                )}
                <p className="mt-1">
                  {t("invoice:header.status")}:{" "}
                  <span className={`font-bold uppercase ${wo.status === "delivered" || wo.status === "ready_for_delivery" ? "text-emerald-400" : "text-amber-400"}`}>
                    {t(`common:status.${wo.status}`)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Bill To + Vehicle */}
          <div className="grid grid-cols-2 gap-0 border-b border-zinc-200">
            {/* Customer */}
            <div className="px-10 py-6 border-r border-zinc-200">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">{t("invoice:customer.billTo")}</p>
              <p className="font-extrabold text-zinc-900 text-base leading-tight">{customer?.fullName ?? "—"}</p>
              {customer?.companyName && (
                <p className="text-sm text-zinc-600 font-medium mt-0.5">{customer.companyName}</p>
              )}
              <div className="mt-2 text-sm text-zinc-600 space-y-0.5 font-mono">
                <p>{customer?.phone ?? "—"}</p>
                {customer?.address && <p>{customer.address}{customer.city ? `, ${customer.city}` : ""}</p>}
                {customer?.taxNumber && (
                  <p className="text-xs text-zinc-400 mt-1">{t("invoice:customer.taxNo")}: {customer.taxNumber}</p>
                )}
              </div>
              {customer?.customerId && (
                <p className="text-[10px] text-zinc-400 font-mono mt-2">{t("invoice:customer.customerId")}: {customer.customerId}</p>
              )}
            </div>

            {/* Vehicle */}
            <div className="px-10 py-6">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">{t("invoice:vehicle.title")}</p>
              <p className="font-extrabold text-zinc-900 text-base capitalize leading-tight">
                Mercedes-Benz {vehicle?.type ?? ""} {vehicle?.subModel ?? ""}
              </p>
              <p className="text-sm text-zinc-500 font-medium mt-0.5">{vehicle?.year}</p>
              <div className="mt-2 space-y-1">
                <div className="inline-flex bg-zinc-100 border border-zinc-300 px-4 py-1 rounded items-center">
                  <span className="font-mono font-extrabold text-zinc-900 tracking-widest text-sm">{vehicle?.plate ?? "—"}</span>
                </div>
                <div className="text-xs text-zinc-500 font-mono space-y-0.5 mt-2">
                  {vehicle?.vin && <p>{t("invoice:vehicle.vin")}: {vehicle.vin}</p>}
                  {vehicle?.engineNumber && <p>{t("invoice:vehicle.engine")}: {vehicle.engineNumber}</p>}
                  {vehicle?.currentMileage && <p>{t("invoice:vehicle.mileage")}: {vehicle.currentMileage.toLocaleString()} {t("invoice:vehicle.km")}</p>}
                  <p>{t("invoice:vehicle.gearbox")}: {vehicle?.gearboxType ?? "—"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Complaint / Services */}
          {(wo.customerComplaint || (wo.serviceTypes && (wo.serviceTypes as string[]).length > 0)) && (
            <div className="px-10 py-5 border-b border-zinc-200 bg-zinc-50">
              {wo.customerComplaint && (
                <div className="mb-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">{t("invoice:details.customerComplaint")}: </span>
                  <span className="text-sm text-zinc-700">{wo.customerComplaint}</span>
                </div>
              )}
              {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 shrink-0">{t("invoice:details.services")}:</span>
                  {(wo.serviceTypes as string[]).map((s) => (
                    <span key={s} className="bg-orange-100 text-orange-800 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded border border-orange-200">
                      {t(`invoice:serviceTypes.${s}`, s.replace(/_/g, " "))}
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
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1.5">{t("invoice:details.technicianDiagnosis")}</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">{inspection.diagnosisNotes}</p>
                </div>
              )}
              {inspection.repairNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1.5">{t("invoice:details.workPerformed")}</p>
                  <p className="text-sm text-zinc-700 leading-relaxed">{inspection.repairNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Line Items Table */}
          <div className="px-10 py-6 border-b border-zinc-200">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">{t("invoice:lineItems.title")}</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-zinc-900 text-white">
                  <th className="text-start px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold rounded-s">{t("invoice:lineItems.description")}</th>
                  <th className="text-start px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold hidden sm:table-cell">{t("invoice:lineItems.partNo")}</th>
                  <th className="text-center px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold w-16">{t("invoice:lineItems.qty")}</th>
                  <th className="text-end px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold">{t("invoice:lineItems.unit", { currency: t("common:currency") })}</th>
                  <th className="text-end px-4 py-2.5 text-[10px] uppercase tracking-wider font-bold rounded-e">{t("invoice:lineItems.total", { currency: t("common:currency") })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono text-xs">
                {/* Labor row */}
                {laborCost > 0 && (
                  <tr className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-bold text-zinc-900 font-sans text-sm">{t("invoice:lineItems.laborCharges")}</p>
                        <p className="text-zinc-500 text-[10px] font-sans mt-0.5">
                          {t("invoice:lineItems.assigned")}: {wo.mechanics && wo.mechanics.length > 0 ? wo.mechanics.map((m: any) => m.fullName).join(", ") : t("invoice:lineItems.workshopTeam")}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-400 hidden sm:table-cell">—</td>
                    <td className="px-4 py-3 text-center text-zinc-600">1</td>
                    <td className="px-4 py-3 text-end">{fmt(laborCost)}</td>
                    <td className="px-4 py-3 text-end font-bold text-zinc-900">{fmt(laborCost)}</td>
                  </tr>
                )}

                {/* Parts rows */}
                {partsList.map((p: any) => {
                  const lineTotal = p.quantity * Number(p.unitPrice);
                  return (
                    <tr key={p.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-zinc-900 font-sans text-sm">{p.part?.name ?? t("invoice:lineItems.unknownPart")}</p>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 hidden sm:table-cell">{p.part?.partNumber ?? "—"}</td>
                      <td className="px-4 py-3 text-center font-bold text-zinc-700">{p.quantity}</td>
                      <td className="px-4 py-3 text-end">{fmt(p.unitPrice)}</td>
                      <td className="px-4 py-3 text-end font-bold text-zinc-900">{fmt(lineTotal)}</td>
                    </tr>
                  );
                })}

                {laborCost === 0 && partsList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-zinc-400 text-xs">
                      {t("invoice:lineItems.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Cost Summary */}
          <div className="px-10 py-6 border-b border-zinc-200">
            <div className="ms-auto max-w-xs space-y-2">
              <div className="flex justify-between text-sm text-zinc-600">
                <span className="font-medium">{t("invoice:summary.labor")}</span>
                <span className="font-mono">{t("common:currency")} {fmt(laborCost)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-600">
                <span className="font-medium">{t("invoice:summary.parts")}</span>
                <span className="font-mono">{t("common:currency")} {fmt(partsCost)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-600 border-t border-zinc-200 pt-2 mt-2">
                <span className="font-semibold">{t("invoice:summary.subtotal")}</span>
                <span className="font-mono font-semibold">{t("common:currency")} {fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-zinc-500">
                <span>{t("invoice:summary.vat")}</span>
                <span className="font-mono">{t("common:currency")} {fmt(vat)}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-900 text-white rounded-md px-4 py-3 mt-2">
                <span className="font-extrabold uppercase tracking-wider text-sm">{t("invoice:summary.totalDue")}</span>
                <span className="font-mono font-extrabold text-xl text-orange-400">{t("common:currency")} {fmt(total)}</span>
              </div>

              {/* Payment status */}
              {wo.paymentStatus && (
                <div className="flex justify-between items-center text-xs mt-2 pt-2 border-t border-zinc-200">
                  <span className="text-zinc-500 font-medium">{t("invoice:summary.paymentStatus")}</span>
                  <span className={`font-bold uppercase tracking-wide px-2.5 py-1 rounded text-[10px] ${
                    wo.paymentStatus === "paid"
                      ? "bg-emerald-100 text-emerald-700"
                      : wo.paymentStatus === "partial"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {t(`invoice:paymentStatus.${wo.paymentStatus}`, wo.paymentStatus)}
                  </span>
                </div>
              )}
              {wo.paymentMethod && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-medium">{t("invoice:summary.paymentMethod")}</span>
                  <span className="font-mono font-semibold text-zinc-700 capitalize">{t(`invoice:paymentMethod.${wo.paymentMethod}`, wo.paymentMethod.replace(/_/g, " "))}</span>
                </div>
              )}
            </div>
          </div>

          {/* Signatures */}
          <div className="px-10 py-8 border-b border-zinc-200 grid grid-cols-3 gap-8">
            {[
              { label: t("invoice:signatures.preparedBy"), sub: t("invoice:signatures.workshop") },
              { label: t("invoice:signatures.receivedBy"), sub: customer?.fullName ?? t("invoice:signatures.customer") },
              { label: t("invoice:signatures.authorizedBy"), sub: t("invoice:signatures.management") },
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
            <div className="space-y-0.5 text-center sm:text-start">
              <p className="font-bold text-zinc-500">{t("invoice:footer.termsTitle")}</p>
              <p>{t("invoice:footer.terms1")}</p>
              <p>{t("invoice:footer.terms2")}</p>
            </div>
            <div className="text-center sm:text-end space-y-0.5 font-mono">
              <p className="font-bold text-zinc-500">{t("common:appName")}</p>
              <p>{t("invoice:footer.generated")}: {formatDate(new Date())}</p>
              <p className="text-[10px]">{t("invoice:footer.invoiceRef")}: {wo.orderNumber}</p>
            </div>
          </div>
        </div>

        {/* Bottom toolbar spacer for screen */}
        <div className="no-print h-12" />
      </div>
    </>
  );
}
