import { pgTable, text, serial, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id"),
  staffId: text("staff_id"),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email"),
  address: text("address"),
  city: text("city"),
  customerType: text("customer_type").default("individual"),
  companyName: text("company_name"),
  taxNumber: text("tax_number"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("customer"),
  specialization: text("specialization"),
  availability: text("availability").default("available"),
  photoUrl: text("photo_url"),
  baseSalary: numeric("base_salary", { precision: 10, scale: 2 }),
  commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }),
  hireDate: text("hire_date"),
  fcmToken: text("fcm_token"),
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
