import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const salariesTable = pgTable("salaries", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").notNull().references(() => usersTable.id),
  month: text("month").notNull(),
  baseSalary: numeric("base_salary", { precision: 10, scale: 2 }).notNull(),
  commissions: numeric("commissions", { precision: 10, scale: 2 }).notNull().default("0"),
  bonuses: numeric("bonuses", { precision: 10, scale: 2 }).notNull().default("0"),
  deductions: numeric("deductions", { precision: 10, scale: 2 }).notNull().default("0"),
  net: numeric("net", { precision: 10, scale: 2 }).notNull().default("0"),
  paidAt: text("paid_at"),
  paymentMethod: text("payment_method"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSalarySchema = createInsertSchema(salariesTable).omit({ id: true, createdAt: true });
export type InsertSalary = z.infer<typeof insertSalarySchema>;
export type Salary = typeof salariesTable.$inferSelect;
