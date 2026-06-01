import { pgTable, text, serial, timestamp, integer, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { vehiclesTable } from "./vehicles";

export const workOrdersTable = pgTable("work_orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  vehicleId: integer("vehicle_id").notNull().references(() => vehiclesTable.id),
  customerId: integer("customer_id").notNull().references(() => usersTable.id),
  mechanicIds: json("mechanic_ids").$type<number[]>().default([]),
  serviceTypes: json("service_types").$type<string[]>().default([]),
  customerComplaint: text("customer_complaint"),
  receptionNotes: text("reception_notes"),
  priority: text("priority").notNull().default("normal"),
  status: text("status").notNull().default("new"),
  estimatedCost: numeric("estimated_cost", { precision: 10, scale: 2 }),
  actualCost: numeric("actual_cost", { precision: 10, scale: 2 }),
  laborCost: numeric("labor_cost", { precision: 10, scale: 2 }),
  partsCost: numeric("parts_cost", { precision: 10, scale: 2 }),
  customerApprovalStatus: text("customer_approval_status"),
  customerApprovalDate: text("customer_approval_date"),
  rejectionReason: text("rejection_reason"),
  paymentMethod: text("payment_method"),
  paymentStatus: text("payment_status").default("pending"),
  estimatedDelivery: text("estimated_delivery"),
  actualDelivery: text("actual_delivery"),
  rating: integer("rating"),
  ratingComment: text("rating_comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
});

export const insertWorkOrderSchema = createInsertSchema(workOrdersTable).omit({ id: true, createdAt: true });
export type InsertWorkOrder = z.infer<typeof insertWorkOrderSchema>;
export type WorkOrder = typeof workOrdersTable.$inferSelect;
