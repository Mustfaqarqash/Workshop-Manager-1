import {
  useGetDashboardStats,
  useGetRevenueChart,
  useGetMechanicPerformance,
  useGetRecentWorkOrders,
  useGetFaultTypes,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Wrench, Car, Users, User, Wallet, PackageX, ClipboardCheck,
  TrendingUp, AlertTriangle, ChevronRight, Activity, ArrowUpRight,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { CurrencyConverter } from "@/components/currency-converter";
import { sarToJod } from "@/lib/currency";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800/50 dark:text-zinc-300 dark:border-zinc-700",
  under_inspection: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50",
  awaiting_approval: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/50",
  in_repair: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-800/50",
  ready_for_testing: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-400 dark:border-teal-800/50",
  ready_for_delivery: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800/30 dark:text-zinc-500 dark:border-zinc-800",
  cancelled: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50",
};

const PIE_COLORS = ["#f97316", "#3b82f6", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#eab308"];

function StatCard({
  title, value, subtitle, icon: Icon, alert, isLoading, trend, delay
}: {
  title: string; value: string | number; subtitle: string;
  icon: React.ElementType; alert?: boolean; isLoading?: boolean; trend?: number; delay?: string;
}) {
  return (
    <Card 
      className={`relative overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 fill-mode-both border-s-4 hover:shadow-md ${alert ? "border-s-destructive bg-destructive/5" : "border-s-primary hover:border-s-primary hover:bg-muted/30"}`}
      style={{ animationDelay: delay || '0ms' }}
    >
      <div className={`absolute -end-4 -top-4 p-3 opacity-[0.03] pointer-events-none ${alert ? "text-destructive" : "text-primary"}`}>
        <Icon className="w-24 h-24 transform -rotate-12" />
      </div>
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4 space-y-0 relative z-10">
        <CardTitle className={`text-[10px] font-bold uppercase tracking-widest ${alert ? "text-destructive" : "text-muted-foreground"}`}>
          {title}
        </CardTitle>
        <div className={`p-1.5 rounded bg-background border ${alert ? "border-destructive/20 text-destructive shadow-[0_0_10px_rgba(239,68,68,0.1)]" : "border-border text-primary shadow-sm"}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 relative z-10">
        {isLoading ? (
          <Skeleton className="h-8 w-20 rounded-sm" />
        ) : (
          <>
            <div className={`text-3xl font-extrabold tracking-tight font-mono ${alert ? "text-destructive" : "text-foreground"}`}>
              {value}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/40">
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${alert ? "text-destructive/80" : "text-muted-foreground"}`}>
                {subtitle}
              </p>
              {trend !== undefined && (
                <span className={`text-[10px] font-bold font-mono flex items-center gap-0.5 ${trend >= 0 ? "text-emerald-600 dark:text-emerald-500" : "text-red-600 dark:text-red-500"}`}>
                  <ArrowUpRight className={`w-3 h-3 ${trend < 0 ? "rotate-90" : ""}`} />
                  {Math.abs(trend)}%
                </span>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { t } = useTranslation(["dashboard", "common", "workOrders"]);
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { queryKey: ["dashboardStats"] },
  });
  const { data: revenueData, isLoading: revenueLoading } = useGetRevenueChart({
    query: { queryKey: ["revenueChart"] },
  });
  const { data: mechanicData, isLoading: mechanicLoading } = useGetMechanicPerformance({
    query: { queryKey: ["mechanicPerformance"] },
  });
  const { data: recentOrders, isLoading: ordersLoading } = useGetRecentWorkOrders({
    query: { queryKey: ["recentWorkOrders"] },
  });
  const { data: faultTypes } = useGetFaultTypes({
    query: { queryKey: ["faultTypes"] },
  });

  const fmtJOD = (v: number) => `${t("common:currency")} ${sarToJod(v).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-widest mb-3">
            <div className="relative flex items-center justify-center w-4 h-4">
               <span className="absolute inline-flex h-full w-full rounded-full bg-primary/40 animate-ping"></span>
               <Activity className="relative w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-primary">{t("dashboard:systemsOnline")}</span>
            <span className="w-1 h-1 rounded-sm bg-border mx-1"></span>
            <span className="font-mono">{formatDate(new Date(), { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("dashboard:title")}</h1>
        </div>
        <Link href="/admin/intake">
          <button className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded border border-primary/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_2px_rgba(0,0,0,0.1)] text-xs font-bold uppercase tracking-widest transition-all hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]">
            <PlusIcon className="w-4 h-4" />
            {t("dashboard:newIntake")}
          </button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          title={t("dashboard:kpi.activeVehicles")}
          value={stats?.vehiclesInWorkshop ?? 0}
          subtitle={t("dashboard:kpi.activeVehiclesSub")}
          icon={Car}
          isLoading={statsLoading}
          delay="50ms"
        />
        <StatCard
          title={t("dashboard:kpi.openOrders")}
          value={stats?.openWorkOrders ?? 0}
          subtitle={t("dashboard:kpi.openOrdersSub")}
          icon={Wrench}
          isLoading={statsLoading}
          delay="100ms"
        />
        <StatCard
          title={t("dashboard:kpi.revenueMtd")}
          value={stats?.monthlyRevenue ? `${(stats.monthlyRevenue / 1000).toFixed(1)}k` : "0"}
          subtitle={t("dashboard:kpi.revenueMtdSub")}
          icon={Wallet}
          isLoading={statsLoading}
          delay="150ms"
        />
        <StatCard
          title={t("dashboard:kpi.customers")}
          value={stats?.totalCustomers ?? 0}
          subtitle={t("dashboard:kpi.customersSub")}
          icon={Users}
          isLoading={statsLoading}
          delay="200ms"
        />
        <StatCard
          title={t("dashboard:kpi.approvals")}
          value={stats?.pendingApprovals ?? 0}
          subtitle={t("dashboard:kpi.approvalsSub")}
          icon={ClipboardCheck}
          alert={(stats?.pendingApprovals ?? 0) > 0}
          isLoading={statsLoading}
          delay="250ms"
        />
        <StatCard
          title={t("dashboard:kpi.lowStock")}
          value={stats?.lowStockParts ?? 0}
          subtitle={t("dashboard:kpi.lowStockSub")}
          icon={PackageX}
          alert={(stats?.lowStockParts ?? 0) > 0}
          isLoading={statsLoading}
          delay="300ms"
        />
      </div>

      {/* Currency Converter */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '350ms' }}>
        <CurrencyConverter />
        <Card className="md:col-span-2 lg:col-span-3 shadow-sm flex flex-col justify-center px-6 py-5 border-border/60 bg-gradient-to-r from-card to-muted/20">
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
               <Activity className="w-3.5 h-3.5 text-primary" />
               {t("dashboard:systemsOnline")}
             </div>
             <div className="h-px flex-1 bg-border/50 mx-4"></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 divide-x divide-border/40">
            {[
              { label: t("dashboard:kpi.revenueMtd"), value: stats?.monthlyRevenue ? fmtJOD(stats.monthlyRevenue) : "—", color: "text-primary" },
              { label: t("dashboard:kpi.openOrders"), value: String(stats?.openWorkOrders ?? "—"), color: "text-foreground" },
              { label: t("dashboard:kpi.activeVehicles"), value: String(stats?.vehiclesInWorkshop ?? "—"), color: "text-foreground" },
              { label: t("dashboard:kpi.approvals"), value: String(stats?.pendingApprovals ?? "—"), color: (stats?.pendingApprovals ?? 0) > 0 ? "text-amber-600 dark:text-amber-500" : "text-foreground" },
            ].map((item, i) => (
              <div key={item.label} className={`flex flex-col ${i !== 0 ? 'ps-6' : ''}`}>
                <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground mb-1.5">{item.label}</span>
                <span className={`font-mono font-bold text-xl ${item.color}`}>{statsLoading ? <Skeleton className="h-7 w-20 rounded-sm" /> : item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '400ms' }}>
        <Card className="lg:col-span-2 shadow-sm border-border/60">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
                <div className="p-1.5 rounded bg-background border border-border shadow-sm">
                   <TrendingUp className="w-3.5 h-3.5 text-primary" />
                </div>
                {t("dashboard:charts.financialTrajectory")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {revenueLoading ? (
              <Skeleton className="h-[280px] w-full rounded-sm" />
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData ?? []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#64748b" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#64748b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)", fontWeight: 600 }} tickFormatter={(v) => v.slice(5)} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)", fontWeight: 600 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} dx={-10} />
                    <Tooltip formatter={(v: number) => [fmtJOD(v), undefined]} contentStyle={{ fontSize: 12, borderRadius: 2, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)", fontFamily: "var(--font-mono)" }} labelStyle={{ fontFamily: "var(--font-sans)", fontWeight: "bold", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-muted-foreground)", marginBottom: 4 }} itemStyle={{ fontWeight: 600 }} />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: "20px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em" }} iconType="circle" />
                    <Area type="monotone" dataKey="revenue" name={t("dashboard:charts.revenue")} stroke="#f97316" fill="url(#revGrad)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#f97316" }} />
                    <Area type="monotone" dataKey="cost" name={t("dashboard:charts.cost")} stroke="#64748b" fill="url(#costGrad)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#64748b" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Work Orders */}
        <Card className="shadow-sm flex flex-col border-border/60">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
                <div className="p-1.5 rounded bg-background border border-border shadow-sm">
                   <ClipboardCheck className="w-3.5 h-3.5 text-primary" />
                </div>
                {t("dashboard:charts.activeQueue")}
              </CardTitle>
              <Link href="/admin/work-orders">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary hover:text-primary/80 cursor-pointer flex items-center transition-colors">
                  {t("common:actions.viewAll")} <ChevronRight className="w-3 h-3 ms-0.5 rtl-mirror" />
                </span>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-hidden flex flex-col">
            {ordersLoading ? (
              <div className="p-4 space-y-4">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-sm" />)}
              </div>
            ) : (
              <div className="divide-y divide-border/40 overflow-auto">
                {(recentOrders ?? []).slice(0, 6).map((order: any) => (
                  <Link key={order.id} href={`/admin/work-orders/${order.id}`}>
                    <div className="p-3.5 hover:bg-muted/30 cursor-pointer transition-colors group flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-foreground group-hover:text-primary transition-colors">{order.orderNumber}</span>
                        <Badge className={`text-[9px] px-1.5 py-0 uppercase tracking-widest font-bold border rounded-sm ${STATUS_COLORS[order.status] ?? "bg-zinc-100"}`} variant="outline">
                          {t(`common:status.${order.status}`)}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-2 overflow-hidden">
                           <User className="w-3 h-3 shrink-0" />
                           <span className="font-semibold truncate">{order.customer?.fullName ?? "—"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border/50 px-1.5 py-0.5 rounded shadow-sm">
                           <Car className="w-3 h-3" />
                           <span className="font-mono text-[10px] font-bold">{order.vehicle?.plate ?? "—"}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
                {(!recentOrders || recentOrders.length === 0) && (
                  <div className="flex flex-col items-center justify-center p-8 text-center h-[280px]">
                    <ClipboardCheck className="w-8 h-8 text-muted-foreground/30 mb-3" />
                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">{t("dashboard:charts.noActiveOrders")}</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '450ms' }}>
        {/* Fault Distribution */}
        <Card className="shadow-sm border-border/60">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/10">
            <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
              <div className="p-1.5 rounded bg-background border border-border shadow-sm">
                 <AlertTriangle className="w-3.5 h-3.5 text-primary" />
              </div>
              {t("dashboard:charts.serviceDistribution")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {!faultTypes || faultTypes.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-sm text-muted-foreground">
                <AlertTriangle className="w-8 h-8 text-muted-foreground/30 mb-3" />
                <p className="font-bold uppercase tracking-widest text-[10px]">{t("dashboard:charts.noDiagnosticData")}</p>
              </div>
            ) : (
              <div className="h-[240px] w-full flex items-center">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={faultTypes.slice(0, 5)} dataKey="count" nameKey="serviceType" cx="50%" cy="50%" innerRadius={55} outerRadius={80} stroke="var(--color-card)" strokeWidth={2}>
                        {faultTypes.slice(0, 5).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 2, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)", fontFamily: "var(--font-mono)" }} itemStyle={{ fontWeight: 600 }} formatter={(val: number) => [val, t("dashboard:charts.incidents")]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 ps-4 flex flex-col justify-center space-y-4 border-s border-border/40 ms-4">
                  {faultTypes.slice(0, 5).map((fault, i) => (
                    <div key={fault.serviceType} className="flex items-center justify-between text-xs group cursor-default">
                      <div className="flex items-center gap-2.5 truncate pe-2">
                        <div className="w-2.5 h-2.5 rounded-sm shrink-0 shadow-sm" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}></div>
                        <span className="truncate capitalize font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{t(`workOrders:serviceTypes.${fault.serviceType}`, { defaultValue: fault.serviceType.replace(/_/g, " ") })}</span>
                      </div>
                      <span className="font-mono font-bold bg-muted px-1.5 py-0.5 rounded-sm">{fault.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mechanic Performance */}
        <Card className="shadow-sm border-border/60">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/10">
            <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
              <div className="p-1.5 rounded bg-background border border-border shadow-sm">
                 <Users className="w-3.5 h-3.5 text-primary" />
              </div>
              {t("dashboard:charts.operatorOutput")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {mechanicLoading ? (
              <Skeleton className="h-[240px] w-full rounded-sm" />
            ) : !mechanicData || mechanicData.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-sm text-muted-foreground">
                <Users className="w-8 h-8 text-muted-foreground/30 mb-3" />
                <p className="font-bold uppercase tracking-widest text-[10px]">{t("dashboard:charts.noOperatorData")}</p>
              </div>
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mechanicData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" opacity={0.5} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-mono)", fontWeight: 600 }} />
                    <YAxis dataKey="fullName" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-foreground)", fontWeight: 600 }} width={100} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 2, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)", fontFamily: "var(--font-mono)" }} cursor={{ fill: "var(--color-muted)", opacity: 0.4 }} />
                    <Bar dataKey="completedOrders" name={t("dashboard:charts.jobsCompleted")} fill="#f97316" radius={[0, 2, 2, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PlusIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="M12 5v14" />
    </svg>
  );
}
