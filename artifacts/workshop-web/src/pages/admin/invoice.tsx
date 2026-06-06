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
  return sarToJod(Number(val)).toLocaleString("en-US", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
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
      <div className="min-h-screen bg-gray-100 p-10 max-w-[800px] mx-auto space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!wo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Wrench className="w-8 h-8 text-muted-foreground" />
        <p className="font-bold text-foreground">{t("invoice:notFound")}</p>
        <Link href="/admin/work-orders">
          <Button variant="outline" size="sm">{t("invoice:backToOrders")}</Button>
        </Link>
      </div>
    );
  }

  const customer  = (wo as any).customer;
  const vehicle   = (wo as any).vehicle;
  const inspection = (inspections as any[])?.[0];
  const partsList  = (parts as any[]) ?? [];

  const laborCost = Number(wo.laborCost ?? 0);
  const partsCost = partsList.reduce((s: number, p: any) => s + p.quantity * Number(p.unitPrice), 0);
  const subtotal  = laborCost + partsCost;
  const vat       = subtotal * VAT_RATE;
  const total     = subtotal + vat;

  const invoiceDate  = new Date(wo.createdAt as string);
  const deliveryDate = wo.actualDelivery
    ? new Date(wo.actualDelivery)
    : wo.estimatedDelivery ? new Date(wo.estimatedDelivery) : null;

  return (
    <>
      <style>{`
        @page { size: A4; margin: 12mm 14mm; }

        @media print {
          html, body  { background: white !important; font-size: 10px !important; }
          .no-print   { display: none !important; }
          .print-wrap { background: white !important; padding: 0 !important; }
          .inv-doc    { box-shadow: none !important; border: 1px solid #000 !important;
                        max-width: 100% !important; }
          /* force every border to black */
          * { border-color: #000 !important; }
          /* strip all colour from text and backgrounds */
          * { color: #000 !important; background-color: transparent !important; }
          /* restore inverted header */
          .inv-header           { background-color: #000 !important;
                                  -webkit-print-color-adjust: exact;
                                  print-color-adjust: exact; }
          .inv-header *         { color: #fff !important; }
          .inv-total-row        { background-color: #000 !important;
                                  -webkit-print-color-adjust: exact;
                                  print-color-adjust: exact; }
          .inv-total-row *      { color: #fff !important; }
          .inv-th-row           { background-color: #e5e5e5 !important;
                                  -webkit-print-color-adjust: exact;
                                  print-color-adjust: exact; }
        }

        @media screen {
          .print-wrap { background: #f0f0f0; min-height: 100vh; padding: 2rem 1rem; }
        }
      `}</style>

      <div className="print-wrap">
        {/* Toolbar */}
        <div className="no-print max-w-[800px] mx-auto mb-4 flex items-center justify-between bg-white border border-gray-300 px-4 py-2 rounded">
          <Link href={`/admin/work-orders/${wo.id}`}>
            <Button variant="ghost" size="sm" className="text-xs font-bold uppercase tracking-widest">
              <ArrowLeft className="w-4 h-4 me-1" /> {t("invoice:toolbar.backToOrder")}
            </Button>
          </Link>
          <Button size="sm" className="text-xs font-bold uppercase tracking-widest bg-black text-white hover:bg-gray-800" onClick={() => window.print()}>
            <Printer className="w-4 h-4 me-1" /> {t("invoice:toolbar.print")}
          </Button>
        </div>

        {/* Document */}
        <div className="inv-doc max-w-[800px] mx-auto bg-white border border-gray-400 font-sans">

          {/* Header — black band */}
          <div className="inv-header bg-black text-white px-6 py-5 flex justify-between items-start gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Wrench className="w-5 h-5" />
                <span className="text-lg font-extrabold uppercase tracking-tight">{t("common:appName")}</span>
              </div>
              <p className="text-xs uppercase tracking-widest opacity-70 mb-3">Vito · Sprinter · Atego</p>
              <div className="text-[10px] font-mono space-y-0.5 opacity-80 uppercase">
                <p>{t("invoice:header.vatRegistration")}: 300000000000003</p>
                <p>{t("invoice:header.tel")}: +966 50 000 0000</p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <p className="text-2xl font-extrabold uppercase tracking-tight">{t("invoice:header.taxInvoice")}</p>
              <p className="font-mono font-bold text-sm mt-1 tracking-widest">{wo.orderNumber}</p>
              <div className="mt-3 text-[10px] font-mono space-y-0.5 uppercase opacity-80">
                <div className="flex justify-end gap-4">
                  <span>{t("invoice:header.date")}:</span>
                  <span className="font-bold opacity-100">{formatDate(invoiceDate, { day: "2-digit", month: "short", year: "numeric" })}</span>
                </div>
                {deliveryDate && (
                  <div className="flex justify-end gap-4">
                    <span>{t("invoice:header.delivery")}:</span>
                    <span className="font-bold opacity-100">{formatDate(deliveryDate, { day: "2-digit", month: "short", year: "numeric" })}</span>
                  </div>
                )}
                <div className="flex justify-end gap-4">
                  <span>{t("invoice:header.status")}:</span>
                  <span className="font-bold opacity-100">{t(`common:status.${wo.status}`)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bill To + Vehicle */}
          <div className="grid grid-cols-2 border-b border-gray-400">
            <div className="px-6 py-4 border-e border-gray-400">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-2">{t("invoice:customer.billTo")}</p>
              <p className="font-extrabold text-sm uppercase">{customer?.fullName ?? "—"}</p>
              {customer?.companyName && <p className="text-xs font-bold uppercase text-gray-600 mt-0.5">{customer.companyName}</p>}
              <div className="mt-2 text-[11px] font-mono space-y-0.5 uppercase text-gray-700">
                <p className="font-bold">{customer?.phone ?? "—"}</p>
                {customer?.address && <p>{customer.address}{customer.city ? `, ${customer.city}` : ""}</p>}
                {customer?.taxNumber && (
                  <p className="text-[10px] text-gray-500 mt-1">{t("invoice:customer.taxNo")}: <span className="font-bold text-gray-800">{customer.taxNumber}</span></p>
                )}
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-2">{t("invoice:vehicle.title")}</p>
              <p className="font-extrabold text-sm uppercase">M-BENZ {vehicle?.type ?? ""} {vehicle?.subModel ?? ""}</p>
              <p className="text-xs text-gray-600 font-bold mt-0.5">{vehicle?.year}</p>
              <div className="mt-2 inline-block border-2 border-black px-3 py-0.5">
                <span className="font-mono font-extrabold text-sm tracking-[0.2em]">{vehicle?.plate ?? "—"}</span>
              </div>
              <div className="mt-2 text-[10px] font-mono space-y-0.5 uppercase text-gray-600">
                {vehicle?.vin && <div className="flex justify-between"><span>{t("invoice:vehicle.vin")}:</span><span className="font-bold text-black">{vehicle.vin}</span></div>}
                {vehicle?.engineNumber && <div className="flex justify-between"><span>{t("invoice:vehicle.engine")}:</span><span className="font-bold text-black">{vehicle.engineNumber}</span></div>}
                {vehicle?.currentMileage && <div className="flex justify-between"><span>{t("invoice:vehicle.mileage")}:</span><span className="font-bold text-black">{vehicle.currentMileage.toLocaleString()} {t("invoice:vehicle.km")}</span></div>}
                <div className="flex justify-between"><span>{t("invoice:vehicle.gearbox")}:</span><span className="font-bold text-black">{vehicle?.gearboxType ?? "—"}</span></div>
              </div>
            </div>
          </div>

          {/* Complaint + Services */}
          {(wo.customerComplaint || (wo.serviceTypes && (wo.serviceTypes as string[]).length > 0)) && (
            <div className="px-6 py-3 border-b border-gray-300 flex flex-wrap items-start gap-x-8 gap-y-2">
              {wo.customerComplaint && (
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-0.5">{t("invoice:details.customerComplaint")}</p>
                  <p className="text-xs text-gray-800">{wo.customerComplaint}</p>
                </div>
              )}
              {(wo.serviceTypes as string[])?.length > 0 && (
                <div className="shrink-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-1">{t("invoice:details.services")}</p>
                  <div className="flex flex-wrap gap-1">
                    {(wo.serviceTypes as string[]).map((s) => (
                      <span key={s} className="border border-gray-400 text-[10px] font-bold uppercase px-2 py-0.5">
                        {t(`invoice:serviceTypes.${s}`, s.replace(/_/g, " "))}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Diagnosis / Repair */}
          {inspection && (inspection.diagnosisNotes || inspection.repairNotes) && (
            <div className="px-6 py-3 border-b border-gray-300 grid grid-cols-2 gap-6">
              {inspection.diagnosisNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-1">{t("invoice:details.technicianDiagnosis")}</p>
                  <p className="text-[11px] font-mono text-gray-800 whitespace-pre-wrap leading-relaxed">{inspection.diagnosisNotes}</p>
                </div>
              )}
              {inspection.repairNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-1">{t("invoice:details.workPerformed")}</p>
                  <p className="text-[11px] font-mono text-gray-800 whitespace-pre-wrap leading-relaxed">{inspection.repairNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Line Items */}
          <table className="w-full border-b-2 border-black text-xs">
            <thead>
              <tr className="inv-th-row bg-gray-100 border-y-2 border-black">
                <th className="text-start px-6 py-2 text-[10px] font-extrabold uppercase tracking-widest">{t("invoice:lineItems.description")}</th>
                <th className="text-start px-3 py-2 text-[10px] font-extrabold uppercase tracking-widest">{t("invoice:lineItems.partNo")}</th>
                <th className="text-center px-3 py-2 text-[10px] font-extrabold uppercase tracking-widest w-10">{t("invoice:lineItems.qty")}</th>
                <th className="text-end px-3 py-2 text-[10px] font-extrabold uppercase tracking-widest">{t("invoice:lineItems.unit", { currency: t("common:currency") })}</th>
                <th className="text-end px-6 py-2 text-[10px] font-extrabold uppercase tracking-widest">{t("invoice:lineItems.total", { currency: t("common:currency") })}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 font-mono">
              {laborCost > 0 && (
                <tr>
                  <td className="px-6 py-2">
                    <p className="font-bold uppercase text-[11px]">{t("invoice:lineItems.laborCharges")}</p>
                    <p className="text-[10px] text-gray-500 uppercase mt-0.5">
                      {t("invoice:lineItems.assigned")}: {wo.mechanics?.length ? wo.mechanics.map((m: any) => m.fullName).join(", ") : t("invoice:lineItems.workshopTeam")}
                    </p>
                  </td>
                  <td className="px-3 py-2 text-gray-400">—</td>
                  <td className="px-3 py-2 text-center font-bold">1</td>
                  <td className="px-3 py-2 text-end">{fmt(laborCost)}</td>
                  <td className="px-6 py-2 text-end font-bold">{fmt(laborCost)}</td>
                </tr>
              )}
              {partsList.map((p: any) => (
                <tr key={p.id}>
                  <td className="px-6 py-2 font-bold uppercase text-[11px]">{p.part?.name ?? t("invoice:lineItems.unknownPart")}</td>
                  <td className="px-3 py-2 text-gray-600">{p.part?.partNumber ?? "—"}</td>
                  <td className="px-3 py-2 text-center font-bold">{p.quantity}</td>
                  <td className="px-3 py-2 text-end">{fmt(p.unitPrice)}</td>
                  <td className="px-6 py-2 text-end font-bold">{fmt(p.quantity * Number(p.unitPrice))}</td>
                </tr>
              ))}
              {laborCost === 0 && partsList.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-gray-400 font-bold uppercase tracking-widest">
                    {t("invoice:lineItems.empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Totals + Payment */}
          <div className="grid grid-cols-2 border-b border-gray-300">
            {/* Payment */}
            <div className="px-6 py-4 border-e border-gray-300 bg-gray-50 flex flex-col justify-center">
              {wo.paymentStatus && (
                <div className="mb-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-0.5">{t("invoice:summary.paymentStatus")}</p>
                  <p className="font-extrabold text-sm uppercase">{t(`invoice:paymentStatus.${wo.paymentStatus}`, wo.paymentStatus)}</p>
                </div>
              )}
              {wo.paymentMethod && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-0.5">{t("invoice:summary.paymentMethod")}</p>
                  <p className="font-mono font-bold text-xs uppercase">{t(`invoice:paymentMethod.${wo.paymentMethod}`, wo.paymentMethod.replace(/_/g, " "))}</p>
                </div>
              )}
            </div>
            {/* Numbers */}
            <div className="px-6 py-4 font-mono text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500 uppercase font-bold">{t("invoice:summary.labor")}</span>
                <span>{t("common:currency")} {fmt(laborCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 uppercase font-bold">{t("invoice:summary.parts")}</span>
                <span>{t("common:currency")} {fmt(partsCost)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-300 pt-1.5">
                <span className="font-bold uppercase">{t("invoice:summary.subtotal")}</span>
                <span className="font-bold">{t("common:currency")} {fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span className="uppercase font-bold">{t("invoice:summary.vat")} (15%)</span>
                <span>{t("common:currency")} {fmt(vat)}</span>
              </div>
              <div className="inv-total-row flex justify-between items-center bg-black text-white px-4 py-2 mt-1">
                <span className="font-extrabold uppercase tracking-widest text-[10px]">{t("invoice:summary.totalDue")}</span>
                <span className="font-extrabold text-base">{t("common:currency")} {fmt(total)}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="px-6 py-5 border-b border-gray-300 grid grid-cols-3 gap-8">
            {[
              { label: t("invoice:signatures.preparedBy"),  sub: t("invoice:signatures.workshop") },
              { label: t("invoice:signatures.receivedBy"),  sub: customer?.fullName ?? t("invoice:signatures.customer") },
              { label: t("invoice:signatures.authorizedBy"), sub: t("invoice:signatures.management") },
            ].map(({ label, sub }) => (
              <div key={label}>
                <div className="border-b-2 border-black h-8 mb-1" />
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500">{label}</p>
                <p className="text-[10px] font-bold uppercase text-gray-800 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-gray-50 flex justify-between items-start gap-6 text-[10px] text-gray-500 font-mono uppercase">
            <div className="space-y-0.5">
              <p className="font-extrabold text-black tracking-widest mb-1">{t("invoice:footer.termsTitle")}</p>
              <p>{t("invoice:footer.terms1")}</p>
              <p>{t("invoice:footer.terms2")}</p>
            </div>
            <div className="text-end space-y-0.5 shrink-0">
              <p className="font-extrabold text-black mb-1">{t("common:appName")}</p>
              <p>{t("invoice:footer.generated")}: {formatDate(new Date())}</p>
              <p>{t("invoice:footer.invoiceRef")}: <span className="font-bold">{wo.orderNumber}</span></p>
            </div>
          </div>
        </div>

        <div className="no-print h-10" />
      </div>
    </>
  );
}
