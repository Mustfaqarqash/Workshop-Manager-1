import { useGetFinancialReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { DollarSign, TrendingUp, TrendingDown, ArrowRightLeft, Activity } from "lucide-react";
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
      <div className="border-b border-border/50 pb-6">
        <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium uppercase tracking-wider mb-2">
          <Activity className="w-3.5 h-3.5 text-primary" />
          <span>{t("reports:eyebrow")}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("reports:title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("reports:subtitle")}</p>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-[120px] w-full rounded-lg" />
            <Skeleton className="h-[120px] w-full rounded-lg" />
            <Skeleton className="h-[120px] w-full rounded-lg" />
          </div>
          <Skeleton className="h-[400px] w-full rounded-lg" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Financial KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <Card className="shadow-sm border-s-4 border-s-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-blue-500" /> {t("reports:cards.totalRevenue")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
                  {currency} {totalRevenue.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  ≈ JOD {sarToJod(totalRevenue).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </p>
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50 text-xs">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-wider font-semibold text-[9px]">{t("reports:cards.labor")}</span>
                    <span className="font-mono font-medium">{(report?.laborRevenue ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-wider font-semibold text-[9px]">{t("reports:cards.parts")}</span>
                    <span className="font-mono font-medium">{(report?.partsRevenue ?? 0).toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-s-4 border-s-red-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-red-500" /> {t("reports:cards.totalCosts")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
                  {currency} {totalCost.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  ≈ JOD {sarToJod(totalCost).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </p>
                <div className="mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground uppercase tracking-wider font-semibold text-[9px]">
                  {t("reports:cards.costsCaption")}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-s-4 border-s-emerald-500 lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500" /> {t("reports:cards.netProfit")}</span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    {totalRevenue ? Math.round((netProfit / totalRevenue) * 100) : 0}% {t("reports:cards.margin")}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold font-mono tracking-tight text-emerald-600 dark:text-emerald-500">
                  {currency} {netProfit.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-emerald-600/70 dark:text-emerald-500/70 mt-0.5">
                  ≈ JOD {sarToJod(netProfit).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </p>
                <div className="mt-3 pt-3 border-t border-border/50 text-xs flex gap-6">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground uppercase tracking-wider font-semibold text-[9px]">{t("reports:cards.pendingInvoices")}</span>
                    <span className="font-mono font-medium text-amber-600 dark:text-amber-500">
                      {Number(report?.pendingInvoicesAmount ?? 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Currency Converter */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <CurrencyConverter className="md:col-span-1" />
            <Card className="md:col-span-3 shadow-sm flex items-center px-6 py-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                    {t("reports:cards.totalRevenue")} in JOD
                  </span>
                  <span className="font-mono font-extrabold text-2xl text-foreground">
                    {sarToJod(totalRevenue).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Jordanian Dinar</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                    {t("reports:cards.totalCosts")} in JOD
                  </span>
                  <span className="font-mono font-extrabold text-2xl text-foreground">
                    {sarToJod(totalCost).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Jordanian Dinar</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                    {t("reports:cards.netProfit")} in JOD
                  </span>
                  <span className="font-mono font-extrabold text-2xl text-emerald-600">
                    {sarToJod(netProfit).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Jordanian Dinar</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Revenue / Cost / Profit Chart */}
          <Card className="shadow-sm">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {t("reports:chart.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report?.periods ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)" }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)" }} tickFormatter={(value) => `${(value / 1000)}k`} dx={-10} />
                    <Tooltip
                      formatter={(value: number) => [`${currency} ${value.toLocaleString()}`, undefined]}
                      contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)", fontFamily: "var(--font-mono)" }}
                      labelStyle={{ fontFamily: "var(--font-sans)", fontWeight: 600, marginBottom: 8, color: "var(--color-muted-foreground)" }}
                    />
                    <Legend wrapperStyle={{ paddingTop: 20, fontSize: 12, fontWeight: 500 }} iconType="circle" />
                    <Area type="monotone" dataKey="revenue" name={t("reports:chart.revenue")} stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} />
                    <Area type="monotone" dataKey="cost" name={t("reports:chart.cost")} stroke="#ef4444" fillOpacity={1} fill="url(#colorCost)" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" name={t("reports:chart.profit")} stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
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
