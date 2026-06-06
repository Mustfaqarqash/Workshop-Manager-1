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
      <div className="min-h-screen bg-zinc-100 p-12 max-w-[860px] mx-auto space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!wo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
          <Wrench className="w-8 h-8 text-muted-foreground" />
        </div>
        <p className="font-bold text-lg text-foreground">{t("invoice:notFound")}</p>
        <Link href="/admin/work-orders">
          <Button variant="outline" className="font-bold uppercase tracking-widest text-xs">{t("invoice:backToOrders")}</Button>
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
      <style>{`
        @page {
          size: A4;
          margin: 8mm 10mm;
        }
        @media print {
          html, body { font-size: 10px !important; background: white !important; }
          .no-print { display: none !important; }
          .print-bg { background: white !important; padding: 0 !important; }
          .invoice-page { box-shadow: none !important; border: none !important; max-width: 100% !important; }
          .print-border-black { border-color: black !important; }
          .print-bg-black { background-color: black !important; color: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-bg-gray { background-color: #f4f4f5 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-text-black { color: black !important; }

          /* Tighten every section */
          .inv-header   { padding: 8px 14px !important; }
          .inv-section  { padding: 6px 14px !important; }
          .inv-cell     { padding: 3px 8px !important; }
          .inv-cell-end { padding: 3px 14px !important; }
          .inv-sig      { padding: 6px 14px !important; }
          .inv-footer   { padding: 5px 14px !important; }

          /* Scale down large text */
          .inv-brand-name { font-size: 16px !important; }
          .inv-invoice-label { font-size: 18px !important; }
          .inv-order-number { font-size: 13px !important; }
          .inv-name { font-size: 13px !important; }
          .inv-plate-text { font-size: 12px !important; }
          .inv-total-amount { font-size: 16px !important; }
          .inv-sig-line { height: 24px !important; }
          .inv-sig-gap { gap: 4px !important; }
          .inv-sigs { gap: 16px !important; gap: 12px !important; }

          /* Tighter table rows */
          .inv-row td { padding-top: 3px !important; padding-bottom: 3px !important; }
        }
        @media screen {
          .print-bg { background: #f4f4f5; min-height: 100vh; padding: 2rem 1rem; }
        }
      `}</style>

      <div className="print-bg">
        {/* Toolbar */}
        <div className="no-print max-w-[860px] mx-auto mb-5 flex items-center justify-between gap-3 bg-white p-3 rounded-lg shadow-sm border border-zinc-200">
          <Link href={`/admin/work-orders/${wo.id}`}>
            <Button variant="ghost" size="sm" className="font-extrabold text-xs tracking-widest uppercase text-zinc-600">
              <ArrowLeft className="w-4 h-4 me-2 rtl-mirror" /> {t("invoice:toolbar.backToOrder")}
            </Button>
          </Link>
          <Button
            size="sm"
            className="font-extrabold text-xs tracking-widest uppercase shadow-sm bg-zinc-900 text-white hover:bg-zinc-800"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4 me-2" /> {t("invoice:toolbar.print")}
          </Button>
        </div>

        {/* Invoice Document */}
        <div className="invoice-page max-w-[860px] mx-auto bg-white shadow-xl rounded-none border border-zinc-200 overflow-hidden font-sans">

          {/* Header Band */}
          <div className="inv-header bg-zinc-950 print-bg-black text-white px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 bg-orange-500 rounded flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="inv-brand-name text-2xl font-extrabold tracking-tight leading-none uppercase">{t("common:appName")}</h1>
                  <p className="text-orange-400 text-[10px] font-bold tracking-[0.2em] uppercase mt-0.5">
                    {t("invoice:header.specialist")}
                  </p>
                </div>
              </div>
              <div className="mt-3 text-zinc-400 text-[10px] space-y-0.5 font-mono uppercase tracking-wider">
                <p className="text-zinc-300 font-bold">Vito · Sprinter · Atego</p>
                <p>{t("invoice:header.vatRegistration")}: <span className="text-white">300000000000003</span></p>
                <p>{t("invoice:header.tel")}: <span className="text-white">+966 50 000 0000</span></p>
              </div>
            </div>
            <div className="text-start md:text-end shrink-0">
              <p className="inv-invoice-label text-3xl font-extrabold tracking-tighter text-white uppercase">{t("invoice:header.taxInvoice")}</p>
              <p className="inv-order-number text-orange-400 font-mono font-extrabold text-base mt-1 tracking-widest">{wo.orderNumber}</p>
              <div className="mt-3 grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1 text-[10px] text-zinc-400 font-mono uppercase tracking-wider">
                <div className="flex justify-between md:justify-end gap-4">
                  <span>{t("invoice:header.date")}:</span>
                  <span className="text-white font-bold">{formatDate(invoiceDate, { day: "2-digit", month: "short", year: "numeric" })}</span>
                </div>
                {deliveryDate && (
                  <div className="flex justify-between md:justify-end gap-4">
                    <span>{t("invoice:header.delivery")}:</span>
                    <span className="text-white font-bold">{formatDate(deliveryDate, { day: "2-digit", month: "short", year: "numeric" })}</span>
                  </div>
                )}
                <div className="flex justify-between md:justify-end gap-4 mt-1">
                  <span>{t("invoice:header.status")}:</span>
                  <span className={`font-bold ${wo.status === "delivered" || wo.status === "ready_for_delivery" ? "text-emerald-400" : "text-amber-400"}`}>
                    {t(`common:status.${wo.status}`)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bill To + Vehicle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border-b-[3px] border-zinc-950 print-border-black">
            {/* Customer */}
            <div className="inv-section px-8 py-5 border-b md:border-b-0 md:border-e border-zinc-200 print-border-black flex flex-col">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-2">{t("invoice:customer.billTo")}</p>
              <p className="inv-name font-extrabold text-zinc-950 text-base leading-tight print-text-black uppercase">{customer?.fullName ?? "—"}</p>
              {customer?.companyName && (
                <p className="text-xs text-zinc-600 font-bold mt-0.5 print-text-black uppercase">{customer.companyName}</p>
              )}
              <div className="mt-3 text-xs text-zinc-700 space-y-0.5 font-mono uppercase print-text-black">
                <p className="font-bold">{customer?.phone ?? "—"}</p>
                {customer?.address && <p>{customer.address}{customer.city ? `, ${customer.city}` : ""}</p>}
                {customer?.taxNumber && (
                  <p className="text-[10px] text-zinc-500 mt-1">{t("invoice:customer.taxNo")}: <span className="font-bold text-zinc-800">{customer.taxNumber}</span></p>
                )}
                {customer?.customerId && (
                  <p className="text-[10px] text-zinc-400">{t("invoice:customer.customerId")}: {customer.customerId}</p>
                )}
              </div>
            </div>

            {/* Vehicle */}
            <div className="inv-section px-8 py-5 flex flex-col print-bg-gray bg-zinc-50">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-2">{t("invoice:vehicle.title")}</p>
              <p className="inv-name font-extrabold text-zinc-950 text-base uppercase leading-tight print-text-black">
                M-BENZ {vehicle?.type ?? ""} {vehicle?.subModel ?? ""}
              </p>
              <p className="text-xs text-zinc-600 font-bold mt-0.5 print-text-black">{vehicle?.year}</p>

              <div className="mt-2 inline-block w-fit">
                <div className="bg-white border-2 border-zinc-950 px-3 py-1 rounded-sm print-border-black">
                  <span className="inv-plate-text font-mono font-extrabold text-zinc-950 tracking-[0.2em] text-base print-text-black">{vehicle?.plate ?? "—"}</span>
                </div>
              </div>

              <div className="mt-3 text-[10px] text-zinc-600 font-mono space-y-1 uppercase print-text-black">
                {vehicle?.vin && <div className="flex justify-between"><span className="text-zinc-400">{t("invoice:vehicle.vin")}:</span> <span className="font-bold text-zinc-900">{vehicle.vin}</span></div>}
                {vehicle?.engineNumber && <div className="flex justify-between"><span className="text-zinc-400">{t("invoice:vehicle.engine")}:</span> <span className="font-bold text-zinc-900">{vehicle.engineNumber}</span></div>}
                {vehicle?.currentMileage && <div className="flex justify-between"><span className="text-zinc-400">{t("invoice:vehicle.mileage")}:</span> <span className="font-bold text-zinc-900">{vehicle.currentMileage.toLocaleString()} {t("invoice:vehicle.km")}</span></div>}
                <div className="flex justify-between"><span className="text-zinc-400">{t("invoice:vehicle.gearbox")}:</span> <span className="font-bold text-zinc-900">{vehicle?.gearboxType ?? "—"}</span></div>
              </div>
            </div>
          </div>

          {/* Complaint + Services (inline, one row) */}
          {(wo.customerComplaint || (wo.serviceTypes && (wo.serviceTypes as string[]).length > 0)) && (
            <div className="inv-section px-8 py-3 border-b border-zinc-200 flex flex-wrap items-start gap-x-10 gap-y-2">
              {wo.customerComplaint && (
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-0.5">{t("invoice:details.customerComplaint")}</p>
                  <p className="text-xs font-medium text-zinc-900 print-text-black">{wo.customerComplaint}</p>
                </div>
              )}
              {wo.serviceTypes && (wo.serviceTypes as string[]).length > 0 && (
                <div className="shrink-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1">{t("invoice:details.services")}</p>
                  <div className="flex items-center flex-wrap gap-1.5">
                    {(wo.serviceTypes as string[]).map((s) => (
                      <span key={s} className="bg-zinc-100 text-zinc-800 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-sm border border-zinc-300 print-border-black print-text-black">
                        {t(`invoice:serviceTypes.${s}`, s.replace(/_/g, " "))}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Diagnosis / Repair Notes */}
          {inspection && (inspection.diagnosisNotes || inspection.repairNotes) && (
            <div className="inv-section px-8 py-3 border-b-2 border-zinc-200 grid grid-cols-1 md:grid-cols-2 gap-4 print-border-black">
              {inspection.diagnosisNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1">{t("invoice:details.technicianDiagnosis")}</p>
                  <p className="text-xs font-mono text-zinc-800 leading-relaxed print-text-black whitespace-pre-wrap">{inspection.diagnosisNotes}</p>
                </div>
              )}
              {inspection.repairNotes && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-1">{t("invoice:details.workPerformed")}</p>
                  <p className="text-xs font-mono text-zinc-800 leading-relaxed print-text-black whitespace-pre-wrap">{inspection.repairNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Line Items Table */}
          <div className="border-b-[3px] border-zinc-950 print-border-black">
            <div className="px-8 pt-4 pb-2">
              <p className="text-base font-extrabold uppercase tracking-tight text-zinc-950 print-text-black">{t("invoice:lineItems.title")}</p>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-y-2 border-zinc-950 print-border-black">
                  <th className="inv-cell-end text-start px-8 py-2 text-[10px] uppercase tracking-widest font-extrabold text-zinc-500">{t("invoice:lineItems.description")}</th>
                  <th className="inv-cell text-start px-3 py-2 text-[10px] uppercase tracking-widest font-extrabold text-zinc-500 hidden sm:table-cell">{t("invoice:lineItems.partNo")}</th>
                  <th className="inv-cell text-center px-3 py-2 text-[10px] uppercase tracking-widest font-extrabold text-zinc-500 w-12">{t("invoice:lineItems.qty")}</th>
                  <th className="inv-cell text-end px-3 py-2 text-[10px] uppercase tracking-widest font-extrabold text-zinc-500">{t("invoice:lineItems.unit", { currency: t("common:currency") })}</th>
                  <th className="inv-cell-end text-end px-8 py-2 text-[10px] uppercase tracking-widest font-extrabold text-zinc-950 print-text-black">{t("invoice:lineItems.total", { currency: t("common:currency") })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono print-text-black">
                {/* Labor row */}
                {laborCost > 0 && (
                  <tr className="inv-row">
                    <td className="inv-cell-end px-8 py-3">
                      <div>
                        <p className="font-extrabold text-zinc-950 font-sans text-xs uppercase tracking-tight print-text-black">{t("invoice:lineItems.laborCharges")}</p>
                        <p className="text-zinc-500 text-[10px] font-sans mt-0.5 uppercase font-bold">
                          {t("invoice:lineItems.assigned")}: {wo.mechanics && wo.mechanics.length > 0 ? wo.mechanics.map((m: any) => m.fullName).join(", ") : t("invoice:lineItems.workshopTeam")}
                        </p>
                      </div>
                    </td>
                    <td className="inv-cell px-3 py-3 text-zinc-400 hidden sm:table-cell">—</td>
                    <td className="inv-cell px-3 py-3 text-center font-bold text-zinc-600">1</td>
                    <td className="inv-cell px-3 py-3 text-end font-bold">{fmt(laborCost)}</td>
                    <td className="inv-cell-end px-8 py-3 text-end font-extrabold text-zinc-950 print-text-black">{fmt(laborCost)}</td>
                  </tr>
                )}

                {/* Parts rows */}
                {partsList.map((p: any) => {
                  const lineTotal = p.quantity * Number(p.unitPrice);
                  return (
                    <tr key={p.id} className="inv-row">
                      <td className="inv-cell-end px-8 py-2">
                        <p className="font-bold text-zinc-900 font-sans uppercase print-text-black">{p.part?.name ?? t("invoice:lineItems.unknownPart")}</p>
                      </td>
                      <td className="inv-cell px-3 py-2 text-zinc-600 font-bold hidden sm:table-cell print-text-black">{p.part?.partNumber ?? "—"}</td>
                      <td className="inv-cell px-3 py-2 text-center font-bold text-zinc-800 print-text-black">{p.quantity}</td>
                      <td className="inv-cell px-3 py-2 text-end font-bold text-zinc-700 print-text-black">{fmt(p.unitPrice)}</td>
                      <td className="inv-cell-end px-8 py-2 text-end font-extrabold text-zinc-950 print-text-black">{fmt(lineTotal)}</td>
                    </tr>
                  );
                })}

                {laborCost === 0 && partsList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-8 py-5 text-center text-zinc-400 text-xs font-sans font-bold uppercase tracking-widest">
                      {t("invoice:lineItems.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Cost Summary & Payment */}
          <div className="grid grid-cols-1 md:grid-cols-2 border-b-2 border-zinc-300 print-border-black">
            {/* Payment details */}
            <div className="inv-section px-8 py-5 border-b md:border-b-0 md:border-e border-zinc-200 flex flex-col justify-center print-border-black bg-zinc-50 print-bg-gray">
              {wo.paymentStatus && (
                <div className="mb-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-0.5">{t("invoice:summary.paymentStatus")}</p>
                  <p className={`font-extrabold text-base uppercase tracking-tight print-text-black ${
                    wo.paymentStatus === "paid" ? "text-emerald-600" :
                    wo.paymentStatus === "partial" ? "text-amber-600" : "text-red-600"
                  }`}>
                    {t(`invoice:paymentStatus.${wo.paymentStatus}`, wo.paymentStatus)}
                  </p>
                </div>
              )}
              {wo.paymentMethod && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-0.5">{t("invoice:summary.paymentMethod")}</p>
                  <p className="font-mono font-extrabold text-zinc-950 text-sm uppercase print-text-black">
                    {t(`invoice:paymentMethod.${wo.paymentMethod}`, wo.paymentMethod.replace(/_/g, " "))}
                  </p>
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="inv-section px-8 py-5 space-y-2 font-mono print-text-black">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-zinc-500 uppercase tracking-wider">{t("invoice:summary.labor")}</span>
                <span className="font-bold">{t("common:currency")} {fmt(laborCost)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-bold text-zinc-500 uppercase tracking-wider">{t("invoice:summary.parts")}</span>
                <span className="font-bold">{t("common:currency")} {fmt(partsCost)}</span>
              </div>
              <div className="flex justify-between text-xs border-t border-zinc-200 pt-2 print-border-black">
                <span className="font-extrabold text-zinc-800 uppercase tracking-wider print-text-black">{t("invoice:summary.subtotal")}</span>
                <span className="font-extrabold text-zinc-950 print-text-black">{t("common:currency")} {fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-bold text-zinc-500 uppercase tracking-wider">{t("invoice:summary.vat")}</span>
                <span className="font-bold text-zinc-700 print-text-black">{t("common:currency")} {fmt(vat)}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950 print-bg-black text-white px-4 py-3 mt-2 border-2 border-zinc-950 print-border-black">
                <span className="font-extrabold uppercase tracking-widest text-xs">{t("invoice:summary.totalDue")}</span>
                <span className="inv-total-amount font-mono font-extrabold text-xl tracking-tight text-white">{t("common:currency")} {fmt(total)}</span>
              </div>
            </div>
          </div>

          {/* Signatures — compact 3-column */}
          <div className="inv-sig px-8 py-6 border-b border-zinc-200 grid grid-cols-3 gap-6 inv-sigs">
            {[
              { label: t("invoice:signatures.preparedBy"), sub: t("invoice:signatures.workshop") },
              { label: t("invoice:signatures.receivedBy"), sub: customer?.fullName ?? t("invoice:signatures.customer") },
              { label: t("invoice:signatures.authorizedBy"), sub: t("invoice:signatures.management") },
            ].map(({ label, sub }) => (
              <div key={label} className="flex flex-col gap-1 inv-sig-gap">
                <div className="inv-sig-line w-full border-b-2 border-zinc-400 print-border-black h-10" />
                <div className="mt-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-500">{label}</p>
                  <p className="text-[10px] text-zinc-950 font-bold uppercase mt-0.5 print-text-black">{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="inv-footer px-8 py-4 bg-zinc-50 print-bg-gray flex flex-col md:flex-row items-center justify-between gap-4 text-[10px] text-zinc-500">
            <div className="space-y-0.5 text-center md:text-start max-w-md font-medium uppercase tracking-wide">
              <p className="font-extrabold text-zinc-900 print-text-black tracking-widest mb-1">{t("invoice:footer.termsTitle")}</p>
              <p>{t("invoice:footer.terms1")}</p>
              <p>{t("invoice:footer.terms2")}</p>
            </div>
            <div className="text-center md:text-end space-y-0.5 font-mono uppercase tracking-wider print-text-black">
              <p className="font-extrabold text-zinc-950 print-text-black text-xs mb-1 font-sans tracking-tight">{t("common:appName")}</p>
              <p className="font-bold">{t("invoice:footer.generated")}: {formatDate(new Date())}</p>
              <p>{t("invoice:footer.invoiceRef")}: <span className="font-bold">{wo.orderNumber}</span></p>
            </div>
          </div>
        </div>

        <div className="no-print h-12" />
      </div>
    </>
  );
}
