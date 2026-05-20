import { pgTable, serial, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const reportTypeEnum = pgEnum("report_type", ["audit_pack", "branch_report", "monthly_report", "executive_report"]);
export const reportStatusEnum = pgEnum("report_status", ["generating", "ready", "failed"]);

export const reportsTable = pgTable("reports", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: reportTypeEnum("type").notNull(),
  status: reportStatusEnum("status").notNull().default("ready"),
  branch_id: integer("branch_id"),
  period: text("period"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({ id: true, created_at: true });
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;
