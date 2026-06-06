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
  Wrench, Car, Users, Wallet, PackageX, ClipboardCheck,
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
  new: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  under_inspection: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  awaiting_approval: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  in_repair: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800",
  ready_for_testing: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800",
  ready_for_delivery: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800/50 dark:text-zinc-400 dark:border-zinc-700/50",
  cancelled: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
};

const PIE_COLORS = ["#f97316", "#3b82f6", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#eab308"];

function StatCard({
  title, value, subtitle, icon: Icon, alert, isLoading, trend,
}: {
  title: string; value: string | number; subtitle: string;
  icon: React.ElementType; alert?: boolean; isLoading?: boolean; trend?: number;
}) {
  return (
    <Card className={`relative overflow-hidden transition-all duration-200 ${alert ? "border-destructive/50 bg-destructive/5 shadow-sm shadow-destructive/10" : "hover:border-primary/30 hover:shadow-sm"}`}>
      <div className={`absolute top-0 end-0 p-3 opacity-[0.07] ${alert ? "text-destructive" : "text-primary"}`}>
        <Icon className="w-16 h-16 transform rotate-12" />
      </div>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 relative z-10">
        <CardTitle className={`text-xs font-semibold uppercase tracking-wider ${alert ? "text-destructive" : "text-muted-foreground"}`}>
          {title}
        </CardTitle>
        <div className={`p-1.5 rounded-md ${alert ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
          <Icon className="w-4 h-4" />
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <>
            <div className={`text-3xl font-extrabold tracking-tight font-mono ${alert ? "text-destructive" : "text-foreground"}`}>
              {value}
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <p className={`text-xs font-medium ${alert ? "text-destructive/80" : "text-muted-foreground"}`}>
                {subtitle}
              </p>
              {trend !== undefined && (
                <span className={`text-[10px] font-bold flex items-center gap-0.5 ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                  <ArrowUpRight className={`w-2.5 h-2.5 ${trend < 0 ? "rotate-90" : ""}`} />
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

  const fmtJOD = (v: number) => `${t("common:currency")} ${sarToJod(Math.round(v)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium uppercase tracking-wider mb-2">
            <Activity className="w-3.5 h-3.5 text-primary" />
            <span>{t("dashboard:systemsOnline")}</span>
            <span className="w-1 h-1 rounded-full bg-border mx-1"></span>
            <span>{formatDate(new Date(), { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("dashboard:title")}</h1>
        </div>
        <Link href="/admin/intake">
          <button className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded border border-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] text-sm font-bold tracking-wide transition-all hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]">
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
        />
        <StatCard
          title={t("dashboard:kpi.openOrders")}
          value={stats?.openWorkOrders ?? 0}
          subtitle={t("dashboard:kpi.openOrdersSub")}
          icon={Wrench}
          isLoading={statsLoading}
        />
        <StatCard
          title={t("dashboard:kpi.revenueMtd")}
          value={stats?.monthlyRevenue ? `${(stats.monthlyRevenue / 1000).toFixed(1)}k` : "0"}
          subtitle={t("dashboard:kpi.revenueMtdSub")}
          icon={Wallet}
          isLoading={statsLoading}
        />
        <StatCard
          title={t("dashboard:kpi.customers")}
          value={stats?.totalCustomers ?? 0}
          subtitle={t("dashboard:kpi.customersSub")}
          icon={Users}
          isLoading={statsLoading}
        />
        <StatCard
          title={t("dashboard:kpi.approvals")}
          value={stats?.pendingApprovals ?? 0}
          subtitle={t("dashboard:kpi.approvalsSub")}
          icon={ClipboardCheck}
          alert={(stats?.pendingApprovals ?? 0) > 0}
          isLoading={statsLoading}
        />
        <StatCard
          title={t("dashboard:kpi.lowStock")}
          value={stats?.lowStockParts ?? 0}
          subtitle={t("dashboard:kpi.lowStockSub")}
          icon={PackageX}
          alert={(stats?.lowStockParts ?? 0) > 0}
          isLoading={statsLoading}
        />
      </div>

      {/* Currency Converter */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <CurrencyConverter />
        <Card className="md:col-span-2 lg:col-span-3 shadow-sm flex flex-col justify-center px-6 py-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("dashboard:systemsOnline")}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { label: t("dashboard:kpi.revenueMtd"), value: stats?.monthlyRevenue ? fmtJOD(stats.monthlyRevenue) : "—", color: "text-primary" },
              { label: t("dashboard:kpi.openOrders"), value: String(stats?.openWorkOrders ?? "—"), color: "text-foreground" },
              { label: t("dashboard:kpi.activeVehicles"), value: String(stats?.vehiclesInWorkshop ?? "—"), color: "text-foreground" },
              { label: t("dashboard:kpi.approvals"), value: String(stats?.pendingApprovals ?? "—"), color: (stats?.pendingApprovals ?? 0) > 0 ? "text-amber-600" : "text-foreground" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">{item.label}</span>
                <span className={`font-mono font-bold text-lg ${item.color}`}>{statsLoading ? "—" : item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="border-b border-border/50 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                {t("dashboard:charts.financialTrajectory")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {revenueLoading ? (
              <Skeleton className="h-[280px] w-full" />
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
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} tickFormatter={(v) => v.slice(5)} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} dx={-10} />
                    <Tooltip formatter={(v: number) => [fmtJOD(v), undefined]} contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)" }} itemStyle={{ fontWeight: 600 }} />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: "20px" }} iconType="circle" />
                    <Area type="monotone" dataKey="revenue" name={t("dashboard:charts.revenue")} stroke="#f97316" fill="url(#revGrad)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#f97316" }} />
                    <Area type="monotone" dataKey="cost" name={t("dashboard:charts.cost")} stroke="#64748b" fill="url(#costGrad)" strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0, fill: "#64748b" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Work Orders */}
        <Card className="shadow-sm flex flex-col">
          <CardHeader className="border-b border-border/50 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-primary" />
                {t("dashboard:charts.activeQueue")}
              </CardTitle>
              <Link href="/admin/work-orders">
                <span className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center">
                  {t("common:actions.viewAll")} <ChevronRight className="w-3 h-3 ms-0.5 rtl-mirror" />
                </span>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-hidden flex flex-col">
            {ordersLoading ? (
              <div className="p-4 space-y-4">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="divide-y divide-border overflow-auto">
                {(recentOrders ?? []).slice(0, 6).map((order: any) => (
                  <Link key={order.id} href={`/admin/work-orders/${order.id}`}>
                    <div className="p-3.5 hover:bg-muted/50 cursor-pointer transition-colors group flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-foreground group-hover:text-primary transition-colors">{order.orderNumber}</span>
                        <Badge className={`text-[10px] px-1.5 py-0 uppercase tracking-wider font-semibold border ${STATUS_COLORS[order.status] ?? "bg-zinc-100"}`} variant="outline">
                          {t(`common:status.${order.status}`)}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-medium truncate me-2">{order.customer?.fullName ?? "—"}</span>
                        <span className="shrink-0 font-mono">{order.vehicle?.plate ?? "—"}</span>
                      </div>
                    </div>
                  </Link>
                ))}
                {(!recentOrders || recentOrders.length === 0) && (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <ClipboardCheck className="w-8 h-8 text-muted-foreground/30 mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">{t("dashboard:charts.noActiveOrders")}</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fault Distribution */}
        <Card className="shadow-sm">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-primary" />
              {t("dashboard:charts.serviceDistribution")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {!faultTypes || faultTypes.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-sm text-muted-foreground">
                <AlertTriangle className="w-8 h-8 text-muted-foreground/30 mb-2" />
                {t("dashboard:charts.noDiagnosticData")}
              </div>
            ) : (
              <div className="h-[240px] w-full flex items-center">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={faultTypes.slice(0, 5)} dataKey="count" nameKey="serviceType" cx="50%" cy="50%" innerRadius={55} outerRadius={80} stroke="var(--color-card)" strokeWidth={2}>
                        {faultTypes.slice(0, 5).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)" }} itemStyle={{ fontWeight: 600 }} formatter={(val: number) => [val, t("dashboard:charts.incidents")]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 ps-4 flex flex-col justify-center space-y-3">
                  {faultTypes.slice(0, 5).map((fault, i) => (
                    <div key={fault.serviceType} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 truncate pe-2">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}></div>
                        <span className="truncate capitalize font-medium">{t(`workOrders:serviceTypes.${fault.serviceType}`, { defaultValue: fault.serviceType.replace(/_/g, " ") })}</span>
                      </div>
                      <span className="font-mono font-bold">{fault.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mechanic Performance */}
        <Card className="shadow-sm">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              {t("dashboard:charts.operatorOutput")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {mechanicLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : !mechanicData || mechanicData.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-sm text-muted-foreground">
                <Users className="w-8 h-8 text-muted-foreground/30 mb-2" />
                {t("dashboard:charts.noOperatorData")}
              </div>
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mechanicData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" opacity={0.5} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <YAxis dataKey="fullName" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-foreground)", fontWeight: 500 }} width={100} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)", color: "var(--color-foreground)" }} cursor={{ fill: "var(--color-muted)" }} />
                    <Bar dataKey="completedOrders" name={t("dashboard:charts.jobsCompleted")} fill="#f97316" radius={[0, 4, 4, 0]} barSize={20} />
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
