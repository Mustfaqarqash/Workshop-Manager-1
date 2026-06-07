import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, vehiclesTable, usersTable, oilChangesTable, workOrdersTable } from "@workspace/db";

const router: IRouter = Router();

function computeOilStatus(oilChange: { mileageAtChange: number; nextChangeMileage: number }, currentMileage: number | null) {
  const km = currentMileage ?? oilChange.mileageAtChange;
  const kmSince = km - oilChange.mileageAtChange;
  const kmRemaining = oilChange.nextChangeMileage - km;
  let status: "ok" | "warning" | "overdue" = "ok";
  if (kmRemaining < 0) status = "overdue";
  else if (kmRemaining < 2000) status = "warning";
  return { kmSinceChange: kmSince, kmRemaining, currentMileage: km, status };
}

router.get("/customer/vehicle-by-plate", async (req, res): Promise<void> => {
  const { plate } = req.query as Record<string, string>;
  if (!plate?.trim()) {
    res.status(400).json({ error: "plate is required" });
    return;
  }

  const [row] = await db
    .select({ vehicle: vehiclesTable, customer: usersTable })
    .from(vehiclesTable)
    .leftJoin(usersTable, eq(vehiclesTable.customerId, usersTable.id))
    .where(sql`UPPER(${vehiclesTable.plate}) = UPPER(${plate.trim()})`)
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Vehicle not found. Please check your plate number." });
    return;
  }

  const { vehicle, customer } = row;
  const { passwordHash: _p, fcmToken: _f, ...safeCustomer } = (customer ?? {}) as typeof customer & { passwordHash?: string; fcmToken?: string };

  const [oilRow] = await db
    .select({ oilChange: oilChangesTable })
    .from(oilChangesTable)
    .where(eq(oilChangesTable.vehicleId, vehicle.id))
    .orderBy(desc(oilChangesTable.changeDate))
    .limit(1);

  const latestOilChange = oilRow
    ? { ...oilRow.oilChange, ...computeOilStatus(oilRow.oilChange, vehicle.currentMileage) }
    : null;

  res.json({
    vehicle: { ...vehicle, customer: safeCustomer },
    customer: safeCustomer,
    latestOilChange,
  });
});

router.get("/customer/oil-history/:vehicleId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.vehicleId) ? req.params.vehicleId[0] : req.params.vehicleId;
  const vehicleId = parseInt(raw, 10);
  if (isNaN(vehicleId)) {
    res.status(400).json({ error: "Invalid vehicleId" });
    return;
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.id, vehicleId))
    .limit(1);

  const rows = await db
    .select()
    .from(oilChangesTable)
    .where(eq(oilChangesTable.vehicleId, vehicleId))
    .orderBy(desc(oilChangesTable.changeDate));

  res.json(rows.map((oc) => ({ ...oc, ...computeOilStatus(oc, vehicle?.currentMileage ?? null) })));
});

router.get("/customer/service-history/:vehicleId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.vehicleId) ? req.params.vehicleId[0] : req.params.vehicleId;
  const vehicleId = parseInt(raw, 10);
  if (isNaN(vehicleId)) {
    res.status(400).json({ error: "Invalid vehicleId" });
    return;
  }

  const rows = await db
    .select()
    .from(workOrdersTable)
    .where(eq(workOrdersTable.vehicleId, vehicleId))
    .orderBy(desc(workOrdersTable.createdAt));

  res.json(rows);
});

export default router;
