import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, oilChangesTable, vehiclesTable } from "@workspace/db";

const router: IRouter = Router();

function computeOilStatus(oilChange: any, currentMileage: number | null) {
  const km = currentMileage ?? oilChange.mileageAtChange;
  const kmSince = km - oilChange.mileageAtChange;
  const kmRemaining = oilChange.nextChangeMileage - km;

  let status: "ok" | "warning" | "overdue" = "ok";
  if (kmRemaining < 0) status = "overdue";
  else if (kmRemaining < 2000) status = "warning";

  return { kmSinceChange: kmSince, kmRemaining, currentMileage: km, status };
}

router.get("/oil-changes", async (req, res): Promise<void> => {
  const { vehicleId } = req.query as Record<string, string>;

  const rows = await db
    .select({ oilChange: oilChangesTable, vehicle: vehiclesTable })
    .from(oilChangesTable)
    .leftJoin(vehiclesTable, eq(oilChangesTable.vehicleId, vehiclesTable.id))
    .where(vehicleId ? eq(oilChangesTable.vehicleId, parseInt(vehicleId, 10)) : undefined)
    .orderBy(desc(oilChangesTable.changeDate));

  res.json(rows.map(({ oilChange, vehicle }) => ({
    ...oilChange,
    ...computeOilStatus(oilChange, vehicle?.currentMileage ?? null),
  })));
});

router.post("/oil-changes", async (req, res): Promise<void> => {
  const { vehicleId, workOrderId, mileageAtChange, oilType, oilSpec, changeDate, nextChangeMileage, nextChangeDate } = req.body;

  if (!vehicleId || !mileageAtChange || !changeDate || !nextChangeMileage) {
    res.status(400).json({ error: "vehicleId, mileageAtChange, changeDate, nextChangeMileage are required" });
    return;
  }

  const [oc] = await db.insert(oilChangesTable).values({
    vehicleId: parseInt(String(vehicleId), 10),
    workOrderId: workOrderId ? parseInt(String(workOrderId), 10) : null,
    mileageAtChange: parseInt(String(mileageAtChange), 10),
    oilType,
    oilSpec,
    changeDate,
    nextChangeMileage: parseInt(String(nextChangeMileage), 10),
    nextChangeDate,
  }).returning();

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, oc.vehicleId)).limit(1);
  res.status(201).json({ ...oc, ...computeOilStatus(oc, vehicle?.currentMileage ?? null) });
});

router.get("/oil-changes/vehicle/:vehicleId/latest", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.vehicleId) ? req.params.vehicleId[0] : req.params.vehicleId;
  const vehicleId = parseInt(raw, 10);

  const [row] = await db
    .select({ oilChange: oilChangesTable, vehicle: vehiclesTable })
    .from(oilChangesTable)
    .leftJoin(vehiclesTable, eq(oilChangesTable.vehicleId, vehiclesTable.id))
    .where(eq(oilChangesTable.vehicleId, vehicleId))
    .orderBy(desc(oilChangesTable.changeDate))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "No oil change records found" });
    return;
  }
  res.json({ ...row.oilChange, ...computeOilStatus(row.oilChange, row.vehicle?.currentMileage ?? null) });
});

export default router;
