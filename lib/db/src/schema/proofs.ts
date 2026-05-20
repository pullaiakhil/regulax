import { pgTable, serial, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const proofFileTypeEnum = pgEnum("proof_file_type", ["screenshot", "document", "spreadsheet", "pdf", "other"]);

export const proofsTable = pgTable("proofs", {
  id: serial("id").primaryKey(),
  file_name: text("file_name").notNull(),
  file_type: proofFileTypeEnum("file_type").notNull(),
  file_path: text("file_path"),
  file_size: integer("file_size"),
  task_id: integer("task_id"),
  uploaded_by: text("uploaded_by").notNull(),
  description: text("description"),
  gemini_analysis: text("gemini_analysis"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertProofSchema = createInsertSchema(proofsTable).omit({ id: true, created_at: true });
export type InsertProof = z.infer<typeof insertProofSchema>;
export type Proof = typeof proofsTable.$inferSelect;
