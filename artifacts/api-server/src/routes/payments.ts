import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, paymentsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/payments", async (req, res): Promise<void> => {
  const { workOrderId } = req.query as Record<string, string>;

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(workOrderId ? eq(paymentsTable.workOrderId, parseInt(workOrderId, 10)) : undefined)
    .orderBy(paymentsTable.paidAt);

  res.json(payments);
});

router.post("/payments", async (req, res): Promise<void> => {
  const { workOrderId, amount, method, notes } = req.body;

  if (!workOrderId || !amount || !method) {
    res.status(400).json({ error: "workOrderId, amount, method are required" });
    return;
  }

  const [payment] = await db.insert(paymentsTable).values({
    workOrderId: parseInt(String(workOrderId), 10),
    amount: String(amount),
    method,
    notes,
  }).returning();

  res.status(201).json(payment);
});

export default router;
