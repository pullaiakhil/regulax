import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, reportsTable } from "@workspace/db";
import {
  GenerateReportBody,
  ListReportsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports", async (_req, res): Promise<void> => {
  const reports = await db.select().from(reportsTable).orderBy(sql`${reportsTable.created_at} DESC`);
  res.json(ListReportsResponse.parse(reports));
});

router.post("/reports", async (req, res): Promise<void> => {
  const parsed = GenerateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db.insert(reportsTable).values({
    ...parsed.data,
    status: "ready",
  }).returning();

  res.status(201).json(report);
});

export default router;
