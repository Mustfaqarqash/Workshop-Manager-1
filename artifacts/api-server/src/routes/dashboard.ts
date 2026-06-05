import { Router, type IRouter } from "express";
import { eq, sql, count, and } from "drizzle-orm";
import { db, workOrdersTable, usersTable, vehiclesTable, partsTable, paymentsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [vehicles] = await db
    .select({ count: count() })
    .from(workOrdersTable)
    .where(sql`${workOrdersTable.status} NOT IN ('delivered', 'cancelled')`);

  const [openOrders] = await db
    .select({ count: count() })
    .from(workOrdersTable)
    .where(sql`${workOrdersTable.status} NOT IN ('delivered', 'cancelled')`);

  const [totalCustomers] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(eq(usersTable.role, "customer"));

  const [activeStaff] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(sql`${usersTable.role} IN ('admin', 'mechanic', 'receptionist') AND ${usersTable.isActive} = true`);

  // Monthly revenue
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyPayments = await db
    .select()
    .from(paymentsTable)
    .where(sql`${paymentsTable.paidAt} >= ${startOfMonth.toISOString()}`);
  const monthlyRevenue = monthlyPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  const [pendingApprovals] = await db
    .select({ count: count() })
    .from(workOrdersTable)
    .where(eq(workOrdersTable.status, "awaiting_approval"));

  const [lowStockParts] = await db
    .select({ count: count() })
    .from(partsTable)
    .where(sql`${partsTable.quantityInStock} <= ${partsTable.minStock}`);

  res.json({
    vehiclesInWorkshop: vehicles.count,
    monthlyRevenue,
    openWorkOrders: openOrders.count,
    activeStaff: activeStaff.count,
    totalCustomers: totalCustomers.count,
    pendingApprovals: pendingApprovals.count,
    lowStockParts: lowStockParts.count,
  });
});

router.get("/dashboard/revenue-chart", async (_req, res): Promise<void> => {
  const months = [];
  const now = new Date();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStr = d.toISOString().slice(0, 7);
    const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);

    const payments = await db
      .select()
      .from(paymentsTable)
      .where(sql`${paymentsTable.paidAt} >= ${d.toISOString()} AND ${paymentsTable.paidAt} < ${nextMonth.toISOString()}`);

    const revenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    // Estimate cost as 60% of revenue for demo
    const cost = revenue * 0.6;

    months.push({ month: monthStr, revenue, cost, profit: revenue - cost });
  }

  res.json(months);
});

router.get("/dashboard/fault-types", async (_req, res): Promise<void> => {
  const orders = await db.select().from(workOrdersTable);
  const counts: Record<string, number> = {};

  for (const order of orders) {
    for (const st of (order.serviceTypes as string[] || [])) {
      counts[st] = (counts[st] || 0) + 1;
    }
  }

  res.json(Object.entries(counts).map(([serviceType, count]) => ({ serviceType, count })).sort((a, b) => b.count - a.count));
});

router.get("/dashboard/mechanic-performance", async (_req, res): Promise<void> => {
  const mechanics = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "mechanic"));

  const result = await Promise.all(mechanics.map(async (m) => {
    const completedOrders = await db
      .select()
      .from(workOrdersTable)
      .where(sql`${workOrdersTable.status} = 'delivered' AND mechanic_ids::jsonb @> to_jsonb(${m.id}::int)`);

    const commissionPct = Number(m.commissionPercent || 0) / 100;
    const earnings = completedOrders.reduce((sum, o) => sum + Number(o.actualCost || 0) * commissionPct, 0);
    const ratings = completedOrders.filter(o => o.rating !== null).map(o => o.rating as number);
    const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

    return {
      staffId: m.id,
      fullName: m.fullName,
      completedOrders: completedOrders.length,
      earnings,
      averageRating: avgRating,
    };
  }));

  res.json(result);
});

router.get("/dashboard/recent-work-orders", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ order: workOrdersTable, vehicle: vehiclesTable, customer: usersTable })
    .from(workOrdersTable)
    .leftJoin(vehiclesTable, eq(workOrdersTable.vehicleId, vehiclesTable.id))
    .leftJoin(usersTable, eq(workOrdersTable.customerId, usersTable.id))
    .orderBy(sql`${workOrdersTable.createdAt} DESC`)
    .limit(10);

  res.json(rows.map(({ order, vehicle, customer }) => {
    const { passwordHash: _, fcmToken: __, ...safeCustomer } = customer || {} as any;
    return { ...order, vehicle, customer: safeCustomer };
  }));
});

router.get("/reports/financial", async (req, res): Promise<void> => {
  const { from, to, groupBy = "month" } = req.query as Record<string, string>;

  const payments = await db.select().from(paymentsTable);
  const orders = await db.select().from(workOrdersTable).where(sql`${workOrdersTable.status} = 'delivered'`);
  const pendingOrders = await db.select().from(workOrdersTable)
    .where(sql`${workOrdersTable.status} NOT IN ('delivered', 'cancelled') AND ${workOrdersTable.paymentStatus} = 'pending'`);

  const totalRevenue = payments.reduce((s, p) => s + Number(p.amount), 0);
  const laborRevenue = orders.reduce((s, o) => s + Number(o.laborCost || 0), 0);
  const partsRevenue = orders.reduce((s, o) => s + Number(o.partsCost || 0), 0);
  const totalCost = totalRevenue * 0.6;
  const netProfit = totalRevenue - totalCost;
  const pendingInvoicesAmount = pendingOrders.reduce((s, o) => s + Number(o.estimatedCost || 0), 0);

  // Build periods (last 12 months)
  const now = new Date();
  const periods = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStr = d.toISOString().slice(0, 7);
    const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const monthPayments = payments.filter(p => {
      const paid = new Date(p.paidAt);
      return paid >= d && paid < nextMonth;
    });
    const rev = monthPayments.reduce((s, p) => s + Number(p.amount), 0);
    periods.push({ month: monthStr, revenue: rev, cost: rev * 0.6, profit: rev * 0.4 });
  }

  res.json({ totalRevenue, totalCost, netProfit, laborRevenue, partsRevenue, pendingInvoicesAmount, periods });
});

export default router;
