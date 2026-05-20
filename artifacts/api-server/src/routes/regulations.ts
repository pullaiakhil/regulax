import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, regulationsTable } from "@workspace/db";
import {
  ListRegulationsQueryParams,
  CreateRegulationBody,
  GetRegulationParams,
  GetRegulationResponse,
  UpdateRegulationParams,
  UpdateRegulationBody,
  UpdateRegulationResponse,
  DeleteRegulationParams,
  ListRegulationsResponse,
  GetRegulationSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/regulations/summary", async (req, res): Promise<void> => {
  const regs = await db.select().from(regulationsTable);
  const by_risk = { low: 0, medium: 0, high: 0, critical: 0 };
  const by_status = { active: 0, pending: 0, expired: 0 };
  const by_source_map: Record<string, number> = {};

  for (const r of regs) {
    by_risk[r.risk_level]++;
    by_status[r.status]++;
    by_source_map[r.source] = (by_source_map[r.source] || 0) + 1;
  }

  const by_source = Object.entries(by_source_map).map(([source, count]) => ({ source, count }));
  res.json(GetRegulationSummaryResponse.parse({ by_risk, by_status, by_source }));
});

router.get("/regulations", async (req, res): Promise<void> => {
  const params = ListRegulationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let query = db.select().from(regulationsTable).$dynamic();
  if (params.data.status) {
    query = query.where(eq(regulationsTable.status, params.data.status));
  }
  if (params.data.risk) {
    query = query.where(eq(regulationsTable.risk_level, params.data.risk));
  }

  const regs = await query.orderBy(sql`${regulationsTable.created_at} DESC`);
  res.json(ListRegulationsResponse.parse(regs.map(r => ({
    ...r,
    affected_teams: r.affected_teams || [],
  }))));
});

router.post("/regulations", async (req, res): Promise<void> => {
  const parsed = CreateRegulationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reg] = await db.insert(regulationsTable).values({
    ...parsed.data,
    affected_teams: parsed.data.affected_teams || [],
  }).returning();

  res.status(201).json(GetRegulationResponse.parse({ ...reg, affected_teams: reg.affected_teams || [] }));
});

router.get("/regulations/:id", async (req, res): Promise<void> => {
  const params = GetRegulationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [reg] = await db.select().from(regulationsTable).where(eq(regulationsTable.id, params.data.id));
  if (!reg) {
    res.status(404).json({ error: "Regulation not found" });
    return;
  }
  res.json(GetRegulationResponse.parse({ ...reg, affected_teams: reg.affected_teams || [] }));
});

router.patch("/regulations/:id", async (req, res): Promise<void> => {
  const params = UpdateRegulationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRegulationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reg] = await db.update(regulationsTable)
    .set({ ...parsed.data, updated_at: new Date() })
    .where(eq(regulationsTable.id, params.data.id))
    .returning();

  if (!reg) {
    res.status(404).json({ error: "Regulation not found" });
    return;
  }
  res.json(UpdateRegulationResponse.parse({ ...reg, affected_teams: reg.affected_teams || [] }));
});

router.delete("/regulations/:id", async (req, res): Promise<void> => {
  const params = DeleteRegulationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [reg] = await db.delete(regulationsTable).where(eq(regulationsTable.id, params.data.id)).returning();
  if (!reg) {
    res.status(404).json({ error: "Regulation not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
