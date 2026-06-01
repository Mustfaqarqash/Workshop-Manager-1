import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, vehiclesTable, usersTable, workOrdersTable } from "@workspace/db";

const router: IRouter = Router();

function generateVehicleId(id: number): string {
  return `VEH-${String(id).padStart(4, "0")}`;
}

router.get("/vehicles", async (req, res): Promise<void> => {
  const { search, customerId, type, limit = "50", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit, 10), 200);
  const off = parseInt(offset, 10);

  const vehicles = await db
    .select({
      vehicle: vehiclesTable,
      customer: usersTable,
    })
    .from(vehiclesTable)
    .leftJoin(usersTable, eq(vehiclesTable.customerId, usersTable.id))
    .where(
      customerId
        ? eq(vehiclesTable.customerId, parseInt(customerId, 10))
        : type
        ? eq(vehiclesTable.type, type)
        : search
        ? sql`(${vehiclesTable.plate} ILIKE ${`%${search}%`} OR ${vehiclesTable.vin} ILIKE ${`%${search}%`})`
        : undefined
    )
    .orderBy(vehiclesTable.createdAt)
    .limit(lim)
    .offset(off);

  res.json(vehicles.map(({ vehicle, customer }) => ({
    ...vehicle,
    customer: customer ? { ...customer, passwordHash: undefined, fcmToken: undefined } : null,
  })));
});

router.post("/vehicles", async (req, res): Promise<void> => {
  const { customerId, type, subModel, year, plate, vin, engineNumber, color, currentMileage, gearboxType = "manual", notes } = req.body;
  if (!customerId || !type || !year || !plate) {
    res.status(400).json({ error: "customerId, type, year, plate are required" });
    return;
  }

  const [vehicle] = await db.insert(vehiclesTable).values({
    vehicleId: "VEH-TEMP",
    customerId: parseInt(String(customerId), 10),
    type, subModel, year: parseInt(String(year), 10), plate, vin, engineNumber, color,
    currentMileage: currentMileage ? parseInt(String(currentMileage), 10) : null,
    gearboxType, notes,
  }).returning();

  const vehicleId = generateVehicleId(vehicle.id);
  const [updated] = await db.update(vehiclesTable).set({ vehicleId }).where(eq(vehiclesTable.id, vehicle.id)).returning();

  const [customer] = await db.select().from(usersTable).where(eq(usersTable.id, updated.customerId)).limit(1);
  const { passwordHash: _, fcmToken: __, ...safeCustomer } = customer || {};

  res.status(201).json({ ...updated, customer: safeCustomer });
});

router.get("/vehicles/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [row] = await db
    .select({ vehicle: vehiclesTable, customer: usersTable })
    .from(vehiclesTable)
    .leftJoin(usersTable, eq(vehiclesTable.customerId, usersTable.id))
    .where(eq(vehiclesTable.id, id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }
  const { passwordHash: _, fcmToken: __, ...safeCustomer } = row.customer || {} as any;
  res.json({ ...row.vehicle, customer: safeCustomer });
});

router.patch("/vehicles/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { subModel, year, plate, vin, engineNumber, color, currentMileage, gearboxType, notes } = req.body;

  const [updated] = await db.update(vehiclesTable)
    .set({ subModel, year, plate, vin, engineNumber, color, currentMileage, gearboxType, notes })
    .where(eq(vehiclesTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }
  res.json(updated);
});

router.get("/vehicles/:id/service-history", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const vehicleId = parseInt(raw, 10);

  const orders = await db
    .select()
    .from(workOrdersTable)
    .where(eq(workOrdersTable.vehicleId, vehicleId))
    .orderBy(workOrdersTable.createdAt);

  res.json(orders);
});

export default router;
