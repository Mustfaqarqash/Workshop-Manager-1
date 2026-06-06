import { useGetFinancialReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingUp, TrendingDown, ArrowRightLeft, Activity } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CurrencyConverter } from "@/components/currency-converter";
import { sarToJod } from "@/lib/currency";

export default function Reports() {
  const { t } = useTranslation(["reports", "common"]);
  const { data: report, isLoading } = useGetFinancialReport();
  const currency = t("common:currency");

  const totalRevenue = Number(report?.totalRevenue ?? 0);
  const totalCost = Number(report?.totalCost ?? 0);
  const netProfit = Number(report?.netProfit ?? 0);

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <div className="border-b border-border/50 pb-6 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-widest mb-3">
          <Activity className="w-3.5 h-3.5 text-primary" />
          <span>{t("reports:eyebrow")}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("reports:title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm font-medium">{t("reports:subtitle")}</p>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-[140px] w-full rounded-sm" />
            <Skeleton className="h-[140px] w-full rounded-sm" />
            <Skeleton className="h-[140px] w-full rounded-sm" />
          </div>
          <Skeleton className="h-[400px] w-full rounded-sm" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Financial KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            <Card className="shadow-sm border-s-4 border-s-blue-500 hover:shadow-md transition-shadow animate-in fade-in slide-in-from-bottom-4 fill-mode-both" style={{ animationDelay: '50ms' }}>
              <CardHeader className="pb-2 pt-5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <div className="p-1 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-500">
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  </div>
                  {t("reports:cards.totalRevenue")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-foreground mt-1">
                  <span className="text-sm font-sans text-muted-foreground font-bold me-1">{currency}</span>
                  {sarToJod(totalRevenue).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </p>
                <div className="flex items-center gap-6 mt-4 pt-4 border-t border-border/40 text-xs">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-widest font-bold text-[9px] mb-1">{t("reports:cards.labor")}</span>
                    <span className="font-mono font-bold">{sarToJod(Number(report?.laborRevenue ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                  </div>
                  <div className="w-px h-8 bg-border/50"></div>
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-widest font-bold text-[9px] mb-1">{t("reports:cards.parts")}</span>
                    <span className="font-mono font-bold">{sarToJod(Number(report?.partsRevenue ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-s-4 border-s-red-500 hover:shadow-md transition-shadow animate-in fade-in slide-in-from-bottom-4 fill-mode-both" style={{ animationDelay: '100ms' }}>
              <CardHeader className="pb-2 pt-5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <div className="p-1 rounded bg-red-50 dark:bg-red-900/20 text-red-500">
                    <TrendingDown className="w-3.5 h-3.5" />
                  </div>
                  {t("reports:cards.totalCosts")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-foreground mt-1">
                  <span className="text-sm font-sans text-muted-foreground font-bold me-1">{currency}</span>
                  {sarToJod(totalCost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </p>
                <div className="mt-4 pt-4 border-t border-border/40 flex flex-col justify-center h-10">
                   <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold text-[9px]">
                     {t("reports:cards.costsCaption")}
                   </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-s-4 border-s-emerald-500 lg:col-span-2 hover:shadow-md transition-shadow animate-in fade-in slide-in-from-bottom-4 fill-mode-both" style={{ animationDelay: '150ms' }}>
              <CardHeader className="pb-2 pt-5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <div className="p-1 rounded bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500">
                      <TrendingUp className="w-3.5 h-3.5" />
                    </div>
                    {t("reports:cards.netProfit")}
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 px-2.5 py-1 rounded-sm border border-emerald-200 dark:border-emerald-800/50 shadow-sm">
                    {totalRevenue ? Math.round((netProfit / totalRevenue) * 100) : 0}% {t("reports:cards.margin")}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-emerald-600 dark:text-emerald-500 mt-1">
                  <span className="text-sm font-sans text-emerald-600/70 dark:text-emerald-500/70 font-bold me-1">{currency}</span>
                  {sarToJod(netProfit).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </p>
                <div className="mt-4 pt-4 border-t border-border/40 text-xs flex gap-6">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-widest font-bold text-[9px] mb-1">{t("reports:cards.pendingInvoices")}</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-500">
                      {currency} {sarToJod(Number(report?.pendingInvoicesAmount ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Currency Converter */}
          <div className="flex animate-in fade-in slide-in-from-bottom-4 fill-mode-both" style={{ animationDelay: '200ms' }}>
            <CurrencyConverter />
          </div>

          {/* Revenue / Cost / Profit Chart */}
          <Card className="shadow-sm border-border/60 animate-in fade-in slide-in-from-bottom-4 fill-mode-both" style={{ animationDelay: '250ms' }}>
            <CardHeader className="border-b border-border/40 pb-4 bg-muted/10">
              <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
                 <div className="p-1.5 rounded bg-background border border-border shadow-sm">
                    <Activity className="w-3.5 h-3.5 text-primary" />
                 </div>
                 {t("reports:chart.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-8">
              <div className="h-[420px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report?.periods ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)", fontWeight: 600 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)", fontWeight: 600 }} tickFormatter={(value) => Math.round(sarToJod(value)).toLocaleString()} dx={-10} />
                    <Tooltip
                      formatter={(value: number) => [`${currency} ${sarToJod(value).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`, undefined]}
                      contentStyle={{ fontSize: 12, borderRadius: 2, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)", fontFamily: "var(--font-mono)" }}
                      labelStyle={{ fontFamily: "var(--font-sans)", fontWeight: "bold", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-muted-foreground)", marginBottom: 6 }}
                      itemStyle={{ fontWeight: 600 }}
                    />
                    <Legend wrapperStyle={{ paddingTop: 20, fontSize: 10, fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em" }} iconType="circle" />
                    <Area type="monotone" dataKey="revenue" name={t("reports:chart.revenue")} stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#3b82f6" }} />
                    <Area type="monotone" dataKey="cost" name={t("reports:chart.cost")} stroke="#ef4444" fillOpacity={1} fill="url(#colorCost)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#ef4444" }} />
                    <Area type="monotone" dataKey="profit" name={t("reports:chart.profit")} stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#10b981" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
