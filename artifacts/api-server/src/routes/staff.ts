import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, usersTable, workOrdersTable } from "@workspace/db";
import { hashPassword } from "./auth";

const router: IRouter = Router();

function generateStaffId(id: number): string {
  return `STAFF-${String(id).padStart(4, "0")}`;
}

async function enrichStaff(user: any) {
  const activeOrders = await db
    .select()
    .from(workOrdersTable)
    .where(sql`${workOrdersTable.status} NOT IN ('delivered', 'cancelled') AND mechanic_ids::jsonb @> to_jsonb(${user.id}::int)`);

  return {
    ...user,
    passwordHash: undefined,
    fcmToken: undefined,
    activeOrderCount: activeOrders.length,
  };
}

router.get("/staff", async (req, res): Promise<void> => {
  const { role, available } = req.query as Record<string, string>;

  const users = await db
    .select()
    .from(usersTable)
    .where(
      role
        ? eq(usersTable.role, role)
        : sql`${usersTable.role} IN ('admin', 'mechanic', 'receptionist')`
    )
    .orderBy(usersTable.fullName);

  const enriched = await Promise.all(
    users
      .filter(u => available === "true" ? u.availability === "available" : true)
      .map(enrichStaff)
  );

  res.json(enriched);
});

router.post("/staff", async (req, res): Promise<void> => {
  const { fullName, phone, email, password, role, specialization, availability = "available", photoUrl, baseSalary, commissionPercent, hireDate } = req.body;

  if (!fullName || !phone || !role) {
    res.status(400).json({ error: "fullName, phone, role are required" });
    return;
  }

  const [user] = await db.insert(usersTable).values({
    fullName,
    phone,
    email,
    passwordHash: hashPassword(password || "workshop123"),
    role,
    specialization,
    availability,
    photoUrl,
    baseSalary: baseSalary ? String(baseSalary) : null,
    commissionPercent: commissionPercent ? String(commissionPercent) : null,
    hireDate,
    isActive: true,
  }).returning();

  const staffId = generateStaffId(user.id);
  const [updated] = await db.update(usersTable).set({ staffId }).where(eq(usersTable.id, user.id)).returning();
  res.status(201).json({ ...updated, passwordHash: undefined, fcmToken: undefined, activeOrderCount: 0 });
});

router.get("/staff/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user) {
    res.status(404).json({ error: "Staff not found" });
    return;
  }
  res.json(await enrichStaff(user));
});

router.patch("/staff/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { fullName, phone, email, specialization, availability, photoUrl, baseSalary, commissionPercent, hireDate } = req.body;

  const [updated] = await db.update(usersTable)
    .set({
      ...(fullName && { fullName }),
      ...(phone && { phone }),
      ...(email !== undefined && { email }),
      ...(specialization !== undefined && { specialization }),
      ...(availability !== undefined && { availability }),
      ...(photoUrl !== undefined && { photoUrl }),
      ...(baseSalary !== undefined && { baseSalary: String(baseSalary) }),
      ...(commissionPercent !== undefined && { commissionPercent: String(commissionPercent) }),
      ...(hireDate !== undefined && { hireDate }),
    })
    .where(eq(usersTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Staff not found" });
    return;
  }
  res.json(await enrichStaff(updated));
});

router.delete("/staff/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

router.get("/staff/:id/performance", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const staffId = parseInt(raw, 10);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, staffId)).limit(1);
  if (!user) {
    res.status(404).json({ error: "Staff not found" });
    return;
  }

  const completedOrders = await db
    .select()
    .from(workOrdersTable)
    .where(sql`${workOrdersTable.status} = 'delivered' AND mechanic_ids::jsonb @> to_jsonb(${staffId}::int)`);

  const commissionPct = Number(user.commissionPercent || 0) / 100;
  const commissions = completedOrders.reduce((sum, o) => sum + Number(o.actualCost || 0) * commissionPct, 0);
  const totalEarnings = Number(user.baseSalary || 0) + commissions;

  const ratings = completedOrders.filter(o => o.rating !== null).map(o => o.rating as number);
  const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

  res.json({
    staffId,
    completedOrders: completedOrders.length,
    totalEarnings,
    commissions,
    averageRating: avgRating,
  });
});

export default router;
