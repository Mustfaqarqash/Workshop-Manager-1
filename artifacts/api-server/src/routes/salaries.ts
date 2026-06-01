import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, salariesTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/salaries", async (req, res): Promise<void> => {
  const { staffId, month } = req.query as Record<string, string>;

  const rows = await db
    .select({ salary: salariesTable, staff: usersTable })
    .from(salariesTable)
    .leftJoin(usersTable, eq(salariesTable.staffId, usersTable.id))
    .where(
      staffId && month
        ? and(eq(salariesTable.staffId, parseInt(staffId, 10)), eq(salariesTable.month, month))
        : staffId
        ? eq(salariesTable.staffId, parseInt(staffId, 10))
        : month
        ? eq(salariesTable.month, month)
        : undefined
    )
    .orderBy(salariesTable.month);

  res.json(rows.map(({ salary, staff }) => {
    const { passwordHash: _, fcmToken: __, ...safeStaff } = staff || {} as any;
    return { ...salary, staff: safeStaff };
  }));
});

router.post("/salaries", async (req, res): Promise<void> => {
  const { staffId, month, baseSalary, commissions = 0, bonuses = 0, deductions = 0, paymentMethod } = req.body;

  if (!staffId || !month || baseSalary == null) {
    res.status(400).json({ error: "staffId, month, baseSalary are required" });
    return;
  }

  const net = Number(baseSalary) + Number(commissions) + Number(bonuses) - Number(deductions);

  const [salary] = await db.insert(salariesTable).values({
    staffId: parseInt(String(staffId), 10),
    month,
    baseSalary: String(baseSalary),
    commissions: String(commissions),
    bonuses: String(bonuses),
    deductions: String(deductions),
    net: String(net),
    paymentMethod,
  }).returning();

  res.status(201).json(salary);
});

router.patch("/salaries/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { commissions, bonuses, deductions, paidAt, paymentMethod } = req.body;

  const [current] = await db.select().from(salariesTable).where(eq(salariesTable.id, id)).limit(1);
  if (!current) {
    res.status(404).json({ error: "Salary record not found" });
    return;
  }

  const newCommissions = commissions !== undefined ? Number(commissions) : Number(current.commissions);
  const newBonuses = bonuses !== undefined ? Number(bonuses) : Number(current.bonuses);
  const newDeductions = deductions !== undefined ? Number(deductions) : Number(current.deductions);
  const net = Number(current.baseSalary) + newCommissions + newBonuses - newDeductions;

  const [updated] = await db.update(salariesTable)
    .set({
      ...(commissions !== undefined && { commissions: String(commissions) }),
      ...(bonuses !== undefined && { bonuses: String(bonuses) }),
      ...(deductions !== undefined && { deductions: String(deductions) }),
      ...(paidAt !== undefined && { paidAt }),
      ...(paymentMethod !== undefined && { paymentMethod }),
      net: String(net),
    })
    .where(eq(salariesTable.id, id))
    .returning();

  res.json(updated);
});

export default router;
