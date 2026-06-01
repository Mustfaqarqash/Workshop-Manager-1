import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, inspectionsTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/inspections", async (req, res): Promise<void> => {
  const { workOrderId } = req.query as Record<string, string>;

  const rows = await db
    .select({ inspection: inspectionsTable, mechanic: usersTable })
    .from(inspectionsTable)
    .leftJoin(usersTable, eq(inspectionsTable.mechanicId, usersTable.id))
    .where(workOrderId ? eq(inspectionsTable.workOrderId, parseInt(workOrderId, 10)) : undefined)
    .orderBy(inspectionsTable.createdAt);

  res.json(rows.map(({ inspection, mechanic }) => {
    const { passwordHash: _, fcmToken: __, ...safeMechanic } = mechanic || {} as any;
    return { ...inspection, mechanic: safeMechanic };
  }));
});

router.post("/inspections", async (req, res): Promise<void> => {
  const { workOrderId, mechanicId, checklist = {}, diagnosisNotes, repairNotes, photos = [] } = req.body;

  if (!workOrderId || !mechanicId) {
    res.status(400).json({ error: "workOrderId and mechanicId are required" });
    return;
  }

  const [inspection] = await db.insert(inspectionsTable).values({
    workOrderId: parseInt(String(workOrderId), 10),
    mechanicId: parseInt(String(mechanicId), 10),
    checklist: checklist as Record<string, string>,
    diagnosisNotes,
    repairNotes,
    photos: photos as string[],
  }).returning();

  res.status(201).json(inspection);
});

router.get("/inspections/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [row] = await db
    .select({ inspection: inspectionsTable, mechanic: usersTable })
    .from(inspectionsTable)
    .leftJoin(usersTable, eq(inspectionsTable.mechanicId, usersTable.id))
    .where(eq(inspectionsTable.id, id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Inspection not found" });
    return;
  }
  const { passwordHash: _, fcmToken: __, ...safeMechanic } = row.mechanic || {} as any;
  res.json({ ...row.inspection, mechanic: safeMechanic });
});

router.patch("/inspections/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { checklist, diagnosisNotes, repairNotes, photos } = req.body;

  const [updated] = await db.update(inspectionsTable)
    .set({
      ...(checklist !== undefined && { checklist }),
      ...(diagnosisNotes !== undefined && { diagnosisNotes }),
      ...(repairNotes !== undefined && { repairNotes }),
      ...(photos !== undefined && { photos }),
    })
    .where(eq(inspectionsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Inspection not found" });
    return;
  }
  res.json(updated);
});

export default router;
