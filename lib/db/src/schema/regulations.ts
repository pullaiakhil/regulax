import { pgTable, serial, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const regulationSourceEnum = pgEnum("regulation_source", ["RBI", "SEBI", "IRDAI", "FEMA", "AML", "KYC", "custom"]);
export const regulationRiskEnum = pgEnum("regulation_risk", ["low", "medium", "high", "critical"]);
export const regulationStatusEnum = pgEnum("regulation_status", ["active", "pending", "expired"]);

export const regulationsTable = pgTable("regulations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  circular_number: text("circular_number").notNull(),
  source: regulationSourceEnum("source").notNull(),
  summary: text("summary"),
  deadline: text("deadline"),
  risk_level: regulationRiskEnum("risk_level").notNull(),
  status: regulationStatusEnum("status").notNull().default("active"),
  affected_teams: text("affected_teams").array().notNull().default([]),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertRegulationSchema = createInsertSchema(regulationsTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertRegulation = z.infer<typeof insertRegulationSchema>;
export type Regulation = typeof regulationsTable.$inferSelect;
