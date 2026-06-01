import { pgTable, serial, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workOrdersTable } from "./work_orders";
import { partsTable } from "./parts";

export const workOrderPartsTable = pgTable("work_order_parts", {
  id: serial("id").primaryKey(),
  workOrderId: integer("work_order_id").notNull().references(() => workOrdersTable.id),
  partId: integer("part_id").notNull().references(() => partsTable.id),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkOrderPartSchema = createInsertSchema(workOrderPartsTable).omit({ id: true, createdAt: true });
export type InsertWorkOrderPart = z.infer<typeof insertWorkOrderPartSchema>;
export type WorkOrderPart = typeof workOrderPartsTable.$inferSelect;
