import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, proofsTable, tasksTable } from "@workspace/db";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  ListProofsQueryParams,
  CreateProofBody,
  DeleteProofParams,
  ListProofsResponse,
  AnalyzeProofParams,
  AnalyzeProofResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const ANALYSIS_PROMPT = `You are RegulaX AI, an expert Indian banking compliance analyst.

A compliance officer has uploaded a proof document for an audit task. Analyze this document metadata and provide:

1. **Document Assessment** — Is this the right type of document for compliance proof? What does it likely contain?
2. **Completeness Check** — What key elements should be present for it to serve as valid audit evidence?
3. **Risk Flags** — Any concerns about sufficiency, timeliness, or authenticity based on available metadata.
4. **Recommended Actions** — What additional evidence or steps might be needed?

Be concise, specific, and professional. Format with bullet points under each section.`;

router.get("/proofs", async (req, res): Promise<void> => {
  const params = ListProofsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let query = db.select().from(proofsTable).$dynamic();
  if (params.data.task_id) {
    query = query.where(eq(proofsTable.task_id, params.data.task_id));
  }

  const proofs = await query.orderBy(sql`${proofsTable.created_at} DESC`);

  const enriched = await Promise.all(proofs.map(async (p) => {
    let task_title: string | null = null;
    if (p.task_id) {
      const [t] = await db.select().from(tasksTable).where(eq(tasksTable.id, p.task_id));
      task_title = t?.title ?? null;
    }
    return { ...p, task_title, created_at: p.created_at instanceof Date ? p.created_at.toISOString() : p.created_at };
  }));

  res.json(ListProofsResponse.parse(enriched));
});

router.post("/proofs", async (req, res): Promise<void> => {
  const parsed = CreateProofBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [proof] = await db.insert(proofsTable).values(parsed.data).returning();
  let task_title: string | null = null;
  if (proof.task_id) {
    const [t] = await db.select().from(tasksTable).where(eq(tasksTable.id, proof.task_id));
    task_title = t?.title ?? null;
  }
  res.status(201).json({ ...proof, task_title });
});

router.delete("/proofs/:id", async (req, res): Promise<void> => {
  const params = DeleteProofParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [proof] = await db.delete(proofsTable).where(eq(proofsTable.id, params.data.id)).returning();
  if (!proof) {
    res.status(404).json({ error: "Proof not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/proofs/:id/analyze", async (req, res): Promise<void> => {
  const params = AnalyzeProofParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [proof] = await db.select().from(proofsTable).where(eq(proofsTable.id, params.data.id));
  if (!proof) {
    res.status(404).json({ error: "Proof not found" });
    return;
  }

  let task_title: string | null = null;
  if (proof.task_id) {
    const [t] = await db.select().from(tasksTable).where(eq(tasksTable.id, proof.task_id));
    task_title = t?.title ?? null;
  }

  const documentContext = `
Document Details:
- File Name: ${proof.file_name}
- File Type: ${proof.file_type}
- File Size: ${proof.file_size ? `${Math.round(proof.file_size / 1024)} KB` : "Unknown"}
- Uploaded By: ${proof.uploaded_by}
- Description: ${proof.description ?? "No description provided"}
- Associated Task: ${task_title ?? "No task linked"}
- Upload Date: ${proof.created_at.toISOString()}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      { role: "user", parts: [{ text: ANALYSIS_PROMPT + "\n\n" + documentContext }] },
    ],
    config: { maxOutputTokens: 2048 },
  });

  const analysis = response.text ?? "Unable to generate analysis.";

  await db.update(proofsTable)
    .set({ gemini_analysis: analysis })
    .where(eq(proofsTable.id, params.data.id));

  res.json(AnalyzeProofResponse.parse({ analysis, proofId: proof.id }));
});

export default router;
