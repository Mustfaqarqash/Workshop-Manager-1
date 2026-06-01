import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { vehiclesTable } from "./vehicles";
import { workOrdersTable } from "./work_orders";

export const oilChangesTable = pgTable("oil_changes", {
  id: serial("id").primaryKey(),
  vehicleId: integer("vehicle_id").notNull().references(() => vehiclesTable.id),
  workOrderId: integer("work_order_id").references(() => workOrdersTable.id),
  mileageAtChange: integer("mileage_at_change").notNull(),
  oilType: text("oil_type"),
  oilSpec: text("oil_spec"),
  changeDate: text("change_date").notNull(),
  nextChangeMileage: integer("next_change_mileage").notNull(),
  nextChangeDate: text("next_change_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOilChangeSchema = createInsertSchema(oilChangesTable).omit({ id: true, createdAt: true });
export type InsertOilChange = z.infer<typeof insertOilChangeSchema>;
export type OilChange = typeof oilChangesTable.$inferSelect;
