import { pgTable, text, serial, timestamp, integer, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workOrdersTable } from "./work_orders";
import { usersTable } from "./users";

export const inspectionsTable = pgTable("inspections", {
  id: serial("id").primaryKey(),
  workOrderId: integer("work_order_id").notNull().references(() => workOrdersTable.id),
  mechanicId: integer("mechanic_id").notNull().references(() => usersTable.id),
  checklist: json("checklist").$type<Record<string, string>>().default({}),
  diagnosisNotes: text("diagnosis_notes"),
  repairNotes: text("repair_notes"),
  photos: json("photos").$type<string[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInspectionSchema = createInsertSchema(inspectionsTable).omit({ id: true, createdAt: true });
export type InsertInspection = z.infer<typeof insertInspectionSchema>;
export type Inspection = typeof inspectionsTable.$inferSelect;
