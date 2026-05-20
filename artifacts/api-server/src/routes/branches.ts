import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, branchesTable } from "@workspace/db";
import {
  CreateBranchBody,
  UpdateBranchParams,
  UpdateBranchBody,
  UpdateBranchResponse,
  ListBranchesResponse,
  GetBranchRiskBreakdownResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/branches/risk-breakdown", async (_req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable);
  const breakdown = { safe: 0, pending: 0, critical: 0 };
  for (const b of branches) {
    breakdown[b.risk_level]++;
  }
  res.json(GetBranchRiskBreakdownResponse.parse(breakdown));
});

router.get("/branches", async (_req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable).orderBy(branchesTable.name);
  res.json(ListBranchesResponse.parse(branches));
});

router.post("/branches", async (req, res): Promise<void> => {
  const parsed = CreateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [branch] = await db.insert(branchesTable).values(parsed.data).returning();
  res.status(201).json(branch);
});

router.patch("/branches/:id", async (req, res): Promise<void> => {
  const params = UpdateBranchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [branch] = await db.update(branchesTable)
    .set(parsed.data)
    .where(eq(branchesTable.id, params.data.id))
    .returning();

  if (!branch) {
    res.status(404).json({ error: "Branch not found" });
    return;
  }
  res.json(UpdateBranchResponse.parse(branch));
});

export default router;
