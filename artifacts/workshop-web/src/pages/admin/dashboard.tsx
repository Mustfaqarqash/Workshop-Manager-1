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
  Wrench,
  Car,
  Users,
  Wallet,
  PackageX,
  ClipboardCheck,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Link } from "wouter";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-gray-100 text-gray-700",
  under_inspection: "bg-blue-100 text-blue-700",
  awaiting_approval: "bg-amber-100 text-amber-700",
  in_repair: "bg-indigo-100 text-indigo-700",
  ready_for_testing: "bg-teal-100 text-teal-700",
  ready_for_delivery: "bg-green-100 text-green-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

const PRIORITY_COLORS: Record<string, string> = {
  normal: "bg-gray-100 text-gray-700",
  urgent: "bg-orange-100 text-orange-700",
  vip: "bg-purple-100 text-purple-700",
};

const PIE_COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2", "#be185d"];

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  alert,
  isLoading,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  alert?: boolean;
  isLoading?: boolean;
}) {
  return (
    <Card className={alert ? "border-destructive/40 bg-destructive/5" : ""}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className={`text-sm font-medium ${alert ? "text-destructive" : ""}`}>
          {title}
        </CardTitle>
        <Icon className={`w-4 h-4 ${alert ? "text-destructive" : "text-muted-foreground"}`} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <>
            <div className={`text-2xl font-bold tabular-nums ${alert ? "text-destructive" : ""}`}>
              {value}
            </div>
            <p className={`text-xs mt-1 ${alert ? "text-destructive/70" : "text-muted-foreground"}`}>
              {subtitle}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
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

  const fmtSAR = (v: number) =>
    `SAR ${Math.round(v).toLocaleString()}`;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workshop Overview</h1>
          <p className="text-muted-foreground mt-1">
            Real-time operational metrics — {new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <Link href="/admin/intake">
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
            <Wrench className="w-4 h-4" />
            New Work Order
          </button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          title="Vehicles In"
          value={stats?.vehiclesInWorkshop ?? 0}
          subtitle="Currently on premises"
          icon={Car}
          isLoading={statsLoading}
        />
        <StatCard
          title="Open Orders"
          value={stats?.openWorkOrders ?? 0}
          subtitle="Active jobs"
          icon={Wrench}
          isLoading={statsLoading}
        />
        <StatCard
          title="Revenue (MTD)"
          value={fmtSAR(stats?.monthlyRevenue ?? 0)}
          subtitle="This month"
          icon={Wallet}
          isLoading={statsLoading}
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers ?? 0}
          subtitle="Registered"
          icon={Users}
          isLoading={statsLoading}
        />
        <StatCard
          title="Pending Approval"
          value={stats?.pendingApprovals ?? 0}
          subtitle="Waiting customer"
          icon={ClipboardCheck}
          alert={(stats?.pendingApprovals ?? 0) > 0}
          isLoading={statsLoading}
        />
        <StatCard
          title="Low Stock"
          value={stats?.lowStockParts ?? 0}
          subtitle="Parts below threshold"
          icon={PackageX}
          alert={(stats?.lowStockParts ?? 0) > 0}
          isLoading={statsLoading}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              Revenue vs Cost — 12 Months
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={revenueData ?? []} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => v.slice(5)}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(v: number) => fmtSAR(v)}
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#2563eb" fill="url(#revGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="cost" name="Cost" stroke="#dc2626" fill="url(#costGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Fault Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {!faultTypes || faultTypes.length === 0 ? (
              <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
                No fault data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={faultTypes.slice(0, 7)}
                    dataKey="count"
                    nameKey="serviceType"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ serviceType, percent }) =>
                      `${serviceType.replace(/_/g, " ")} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {(faultTypes.slice(0, 7)).map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Mechanic Performance — Completed Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {mechanicLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : !mechanicData || mechanicData.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center text-sm text-muted-foreground">
                No mechanic data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={mechanicData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="fullName" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="completedOrders" name="Completed Orders" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent Work Orders */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Recent Orders</CardTitle>
              <Link href="/admin/work-orders">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {ordersLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {(recentOrders ?? []).slice(0, 6).map((order: any) => (
                  <Link key={order.id} href={`/admin/work-orders/${order.id}`}>
                    <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 cursor-pointer group">
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-medium truncate">{order.orderNumber}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {order.customer?.fullName ?? "—"} · {order.vehicle?.plate ?? "—"}
                        </p>
                      </div>
                      <Badge
                        className={`text-[10px] px-1.5 py-0.5 shrink-0 ml-2 ${STATUS_COLORS[order.status] ?? "bg-gray-100"}`}
                        variant="outline"
                      >
                        {order.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  </Link>
                ))}
                {(!recentOrders || recentOrders.length === 0) && (
                  <p className="text-xs text-muted-foreground py-4 text-center">No recent orders</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
