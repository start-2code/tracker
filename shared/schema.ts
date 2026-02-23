import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, date, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  clientCode: text("client_code").notNull(),
  name: text("name").notNull(),
  firstName: text("first_name").notNull().default(""),
  email: text("email").notNull(),
  office: text("office").notNull(),
  niNumber: text("ni_number").notNull(),
  assignee: text("assignee").notNull().default(""),
  recordsIn: boolean("records_in").notNull().default(false),
  inProgress: boolean("in_progress").notNull().default(false),
  readyForReview: boolean("ready_for_review").notNull().default(false),
  reviewed: boolean("reviewed").notNull().default(false),
  signed: boolean("signed").notNull().default(false),
  submitted: boolean("submitted").notNull().default(false),
  deadline: text("deadline").notNull(),
});

export const accessLogs = pgTable("access_logs", {
  id: serial("id").primaryKey(),
  assigneeName: text("assignee_name").notNull(),
  loggedInAt: timestamp("logged_in_at").notNull().defaultNow(),
});

export const insertClientSchema = createInsertSchema(clients).omit({ id: true });
export const updateClientSchema = createInsertSchema(clients).omit({ id: true }).partial();

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertAccessLog = z.infer<typeof insertAccessLogSchema>;
export type AccessLog = typeof accessLogs.$inferSelect;

export const insertAccessLogSchema = createInsertSchema(accessLogs).omit({ id: true, loggedInAt: true });

export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  assigneeName: text("assignee_name").notNull().unique(),
  visibleColumns: text("visible_columns").array().notNull(),
});

export type UserPreference = typeof userPreferences.$inferSelect;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
