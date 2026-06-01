import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  vehicleId: text("vehicle_id").notNull().unique(),
  customerId: integer("customer_id").notNull().references(() => usersTable.id),
  type: text("type").notNull(),
  subModel: text("sub_model"),
  year: integer("year").notNull(),
  plate: text("plate").notNull().unique(),
  vin: text("vin"),
  engineNumber: text("engine_number"),
  color: text("color"),
  currentMileage: integer("current_mileage"),
  gearboxType: text("gearbox_type").notNull().default("manual"),
  notes: text("notes"),
  lastServiceDate: text("last_service_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertVehicleSchema = createInsertSchema(vehiclesTable).omit({ id: true, createdAt: true });
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Vehicle = typeof vehiclesTable.$inferSelect;
