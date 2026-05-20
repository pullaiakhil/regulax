import { pgTable, serial, text, timestamp, real, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const branchRiskEnum = pgEnum("branch_risk", ["safe", "pending", "critical"]);

export const branchesTable = pgTable("branches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  risk_level: branchRiskEnum("risk_level").notNull().default("safe"),
  compliance_score: real("compliance_score").notNull().default(100),
  pending_tasks: integer("pending_tasks").notNull().default(0),
  manager: text("manager").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertBranchSchema = createInsertSchema(branchesTable).omit({ id: true, created_at: true });
export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branchesTable.$inferSelect;
