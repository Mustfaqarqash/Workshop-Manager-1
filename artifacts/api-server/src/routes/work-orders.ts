import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, workOrdersTable, vehiclesTable, usersTable, workOrderPartsTable, partsTable, notificationsTable } from "@workspace/db";

const router: IRouter = Router();

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(Math.random() * 9000) + 1000;
  return `WO-${year}-${String(num).padStart(4, "0")}`;
}

async function getOrderWithDetails(id: number) {
  const [row] = await db
    .select({ order: workOrdersTable, vehicle: vehiclesTable, customer: usersTable })
    .from(workOrdersTable)
    .leftJoin(vehiclesTable, eq(workOrdersTable.vehicleId, vehiclesTable.id))
    .leftJoin(usersTable, eq(workOrdersTable.customerId, usersTable.id))
    .where(eq(workOrdersTable.id, id))
    .limit(1);

  if (!row) return null;

  const { passwordHash: _, fcmToken: __, ...safeCustomer } = row.customer || {} as any;
  return { ...row.order, vehicle: row.vehicle, customer: safeCustomer };
}

router.get("/work-orders", async (req, res): Promise<void> => {
  const { status, mechanicId, vehicleType, priority, customerId, search, dateFrom, dateTo, limit = "50", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit, 10), 200);
  const off = parseInt(offset, 10);

  const rows = await db
    .select({ order: workOrdersTable, vehicle: vehiclesTable, customer: usersTable })
    .from(workOrdersTable)
    .leftJoin(vehiclesTable, eq(workOrdersTable.vehicleId, vehiclesTable.id))
    .leftJoin(usersTable, eq(workOrdersTable.customerId, usersTable.id))
    .where(
      status ? eq(workOrdersTable.status, status) :
      priority ? eq(workOrdersTable.priority, priority) :
      customerId ? eq(workOrdersTable.customerId, parseInt(customerId, 10)) :
      undefined
    )
    .orderBy(workOrdersTable.createdAt)
    .limit(lim)
    .offset(off);

  res.json(rows.map(({ order, vehicle, customer }) => {
    const { passwordHash: _, fcmToken: __, ...safeCustomer } = customer || {} as any;
    return { ...order, vehicle, customer: safeCustomer };
  }));
});

router.post("/work-orders", async (req, res): Promise<void> => {
  const { vehicleId, customerId, mechanicIds = [], serviceTypes = [], customerComplaint, receptionNotes, priority = "normal", estimatedCost, estimatedDelivery, paymentMethod } = req.body;

  if (!vehicleId || !customerId) {
    res.status(400).json({ error: "vehicleId and customerId are required" });
    return;
  }

  const orderNumber = generateOrderNumber();

  const [order] = await db.insert(workOrdersTable).values({
    orderNumber,
    vehicleId: parseInt(String(vehicleId), 10),
    customerId: parseInt(String(customerId), 10),
    mechanicIds: mechanicIds as number[],
    serviceTypes: serviceTypes as string[],
    customerComplaint,
    receptionNotes,
    priority,
    status: "new",
    estimatedCost: estimatedCost ? String(estimatedCost) : null,
    estimatedDelivery,
    paymentMethod,
    paymentStatus: "pending",
  }).returning();

  // Create notification for customer
  await db.insert(notificationsTable).values({
    userId: parseInt(String(customerId), 10),
    type: "vehicle_received",
    title: "Vehicle Received",
    message: `Your vehicle has been received. Work Order: ${orderNumber}`,
    relatedId: order.id,
    isRead: false,
  }).catch(() => {});

  const result = await getOrderWithDetails(order.id);
  res.status(201).json(result);
});

router.get("/work-orders/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const result = await getOrderWithDetails(id);
  if (!result) {
    res.status(404).json({ error: "Work order not found" });
    return;
  }
  res.json(result);
});

router.patch("/work-orders/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const { mechanicIds, serviceTypes, customerComplaint, receptionNotes, priority, estimatedCost, actualCost, laborCost, partsCost, estimatedDelivery, paymentMethod, paymentStatus } = req.body;

  await db.update(workOrdersTable).set({
    ...(mechanicIds !== undefined && { mechanicIds }),
    ...(serviceTypes !== undefined && { serviceTypes }),
    ...(customerComplaint !== undefined && { customerComplaint }),
    ...(receptionNotes !== undefined && { receptionNotes }),
    ...(priority !== undefined && { priority }),
    ...(estimatedCost !== undefined && { estimatedCost: String(estimatedCost) }),
    ...(actualCost !== undefined && { actualCost: String(actualCost) }),
    ...(laborCost !== undefined && { laborCost: String(laborCost) }),
    ...(partsCost !== undefined && { partsCost: String(partsCost) }),
    ...(estimatedDelivery !== undefined && { estimatedDelivery }),
    ...(paymentMethod !== undefined && { paymentMethod }),
    ...(paymentStatus !== undefined && { paymentStatus }),
  }).where(eq(workOrdersTable.id, id));

  const result = await getOrderWithDetails(id);
  if (!result) {
    res.status(404).json({ error: "Work order not found" });
    return;
  }
  res.json(result);
});

router.delete("/work-orders/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(workOrdersTable).where(eq(workOrdersTable.id, id));
  res.sendStatus(204);
});

router.patch("/work-orders/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { status } = req.body;

  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }

  const updateData: Record<string, any> = { status };
  if (status === "delivered") {
    updateData.deliveredAt = new Date();
  }

  const [order] = await db.update(workOrdersTable).set(updateData).where(eq(workOrdersTable.id, id)).returning();
  if (!order) {
    res.status(404).json({ error: "Work order not found" });
    return;
  }

  // Create notification
  const notifMap: Record<string, { type: string; title: string; message: string }> = {
    under_inspection: { type: "inspection_complete", title: "Inspection Started", message: "Your vehicle is now being inspected." },
    awaiting_approval: { type: "cost_estimate", title: "Cost Estimate Ready", message: "A cost estimate is ready for your approval." },
    in_repair: { type: "repair_started", title: "Repair Started", message: "Work has begun on your vehicle." },
    ready_for_delivery: { type: "vehicle_ready", title: "Vehicle Ready", message: "Your vehicle is ready for pickup!" },
    delivered: { type: "invoice_available", title: "Invoice Available", message: "Your invoice is now available." },
  };

  if (notifMap[status]) {
    const notif = notifMap[status];
    await db.insert(notificationsTable).values({
      userId: order.customerId,
      type: notif.type,
      title: notif.title,
      message: notif.message,
      relatedId: id,
      isRead: false,
    }).catch(() => {});
  }

  const result = await getOrderWithDetails(id);
  res.json(result);
});

router.post("/work-orders/:id/approve", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { approved, rejectionReason } = req.body;

  const newStatus = approved ? "in_repair" : "cancelled";
  const [order] = await db.update(workOrdersTable).set({
    customerApprovalStatus: approved ? "approved" : "rejected",
    customerApprovalDate: new Date().toISOString(),
    status: newStatus,
    rejectionReason: !approved ? rejectionReason : null,
  }).where(eq(workOrdersTable.id, id)).returning();

  if (!order) {
    res.status(404).json({ error: "Work order not found" });
    return;
  }

  const result = await getOrderWithDetails(id);
  res.json(result);
});

router.get("/work-orders/:id/parts", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const woId = parseInt(raw, 10);

  const rows = await db
    .select({ wop: workOrderPartsTable, part: partsTable })
    .from(workOrderPartsTable)
    .leftJoin(partsTable, eq(workOrderPartsTable.partId, partsTable.id))
    .where(eq(workOrderPartsTable.workOrderId, woId));

  res.json(rows.map(({ wop, part }) => ({ ...wop, part })));
});

router.post("/work-orders/:id/parts", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const woId = parseInt(raw, 10);
  const { partId, quantity, unitPrice } = req.body;

  if (!partId || !quantity || !unitPrice) {
    res.status(400).json({ error: "partId, quantity, unitPrice required" });
    return;
  }

  const [wop] = await db.insert(workOrderPartsTable).values({
    workOrderId: woId,
    partId: parseInt(String(partId), 10),
    quantity: parseInt(String(quantity), 10),
    unitPrice: String(unitPrice),
  }).returning();

  // Deduct from inventory
  await db.execute(sql`UPDATE parts SET quantity_in_stock = quantity_in_stock - ${parseInt(String(quantity), 10)} WHERE id = ${parseInt(String(partId), 10)}`);

  const [part] = await db.select().from(partsTable).where(eq(partsTable.id, wop.partId)).limit(1);
  res.status(201).json({ ...wop, part });
});

router.post("/work-orders/:id/rating", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { rating, comment } = req.body;

  await db.update(workOrdersTable).set({ rating: parseInt(String(rating), 10), ratingComment: comment }).where(eq(workOrdersTable.id, id));
  const result = await getOrderWithDetails(id);
  res.json(result);
});

export default router;
