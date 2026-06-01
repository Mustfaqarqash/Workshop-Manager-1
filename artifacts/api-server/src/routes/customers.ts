import { Router, type IRouter } from "express";
import { eq, ilike, or, sql } from "drizzle-orm";
import { db, usersTable, vehiclesTable, workOrdersTable, paymentsTable } from "@workspace/db";
import { hashPassword } from "./auth";

const router: IRouter = Router();

function generateCustomerId(id: number): string {
  return `CUST-${String(id).padStart(4, "0")}`;
}

router.get("/customers", async (req, res): Promise<void> => {
  const { search, limit = "50", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit, 10), 200);
  const off = parseInt(offset, 10);

  let query = db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "customer"));

  const results = await db
    .select()
    .from(usersTable)
    .where(
      search
        ? sql`${usersTable.role} = 'customer' AND (${usersTable.fullName} ILIKE ${`%${search}%`} OR ${usersTable.phone} ILIKE ${`%${search}%`} OR ${usersTable.customerId} ILIKE ${`%${search}%`})`
        : eq(usersTable.role, "customer")
    )
    .orderBy(usersTable.createdAt)
    .limit(lim)
    .offset(off);

  res.json(results.map(u => ({ ...u, passwordHash: undefined, fcmToken: undefined })));
});

router.post("/customers", async (req, res): Promise<void> => {
  const { fullName, phone, address, city, customerType = "individual", companyName, taxNumber, notes } = req.body;
  if (!fullName || !phone) {
    res.status(400).json({ error: "fullName and phone are required" });
    return;
  }

  const defaultPassword = hashPassword("workshop123");

  const [user] = await db.insert(usersTable).values({
    fullName,
    phone,
    address,
    city,
    customerType,
    companyName,
    taxNumber,
    notes,
    passwordHash: defaultPassword,
    role: "customer",
    isActive: true,
  }).returning();

  const customerId = generateCustomerId(user.id);
  const [updated] = await db.update(usersTable).set({ customerId }).where(eq(usersTable.id, user.id)).returning();
  const { passwordHash: _, fcmToken: __, ...safe } = updated;
  res.status(201).json(safe);
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user || user.role !== "customer") {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const { passwordHash: _, fcmToken: __, ...safe } = user;
  res.json(safe);
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { fullName, phone, address, city, customerType, companyName, taxNumber, notes, isActive } = req.body;
  const [updated] = await db.update(usersTable)
    .set({ fullName, phone, address, city, customerType, companyName, taxNumber, notes, isActive })
    .where(eq(usersTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  const { passwordHash: _, fcmToken: __, ...safe } = updated;
  res.json(safe);
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

router.get("/customers/:id/summary", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const customerId = parseInt(raw, 10);

  const vehicles = await db.select().from(vehiclesTable).where(eq(vehiclesTable.customerId, customerId));
  const orders = await db.select().from(workOrdersTable).where(eq(workOrdersTable.customerId, customerId));
  const payments = await db.select().from(paymentsTable);

  const relevantPayments = payments.filter(p => orders.some(o => o.id === p.workOrderId));
  const totalSpend = relevantPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const lastVisit = orders.length > 0 ? orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt.toISOString() : null;

  res.json({
    customerId,
    vehicleCount: vehicles.length,
    totalOrders: orders.length,
    totalSpend,
    lastVisit,
  });
});

export default router;
