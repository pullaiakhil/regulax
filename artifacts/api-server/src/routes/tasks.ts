import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, tasksTable, branchesTable, regulationsTable } from "@workspace/db";
import {
  ListTasksQueryParams,
  CreateTaskBody,
  GetTaskParams,
  GetTaskResponse,
  UpdateTaskParams,
  UpdateTaskBody,
  UpdateTaskResponse,
  DeleteTaskParams,
  ListTasksResponse,
  GetKanbanBoardResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichTask(task: typeof tasksTable.$inferSelect) {
  let branch_name: string | null = null;
  let regulation_title: string | null = null;

  if (task.branch_id) {
    const [b] = await db.select().from(branchesTable).where(eq(branchesTable.id, task.branch_id));
    branch_name = b?.name ?? null;
  }
  if (task.regulation_id) {
    const [r] = await db.select().from(regulationsTable).where(eq(regulationsTable.id, task.regulation_id));
    regulation_title = r?.title ?? null;
  }
  return { ...task, branch_name, regulation_title };
}

router.get("/tasks/kanban", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).orderBy(sql`${tasksTable.created_at} DESC`);
  const enriched = await Promise.all(tasks.map(enrichTask));

  const board = {
    pending: enriched.filter(t => t.status === "pending"),
    in_progress: enriched.filter(t => t.status === "in_progress"),
    waiting_proof: enriched.filter(t => t.status === "waiting_proof"),
    completed: enriched.filter(t => t.status === "completed"),
    escalated: enriched.filter(t => t.status === "escalated"),
  };

  res.json(GetKanbanBoardResponse.parse(board));
});

router.get("/tasks", async (req, res): Promise<void> => {
  const params = ListTasksQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let query = db.select().from(tasksTable).$dynamic();
  if (params.data.status) {
    query = query.where(eq(tasksTable.status, params.data.status));
  }
  if (params.data.branch_id) {
    query = query.where(eq(tasksTable.branch_id, params.data.branch_id));
  }

  const tasks = await query.orderBy(sql`${tasksTable.created_at} DESC`);
  const enriched = await Promise.all(tasks.map(enrichTask));
  res.json(ListTasksResponse.parse(enriched));
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [task] = await db.insert(tasksTable).values(parsed.data).returning();
  const enriched = await enrichTask(task);
  res.status(201).json(GetTaskResponse.parse(enriched));
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, params.data.id));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  const enriched = await enrichTask(task);
  res.json(GetTaskResponse.parse(enriched));
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [task] = await db.update(tasksTable)
    .set({ ...parsed.data, updated_at: new Date() })
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  const enriched = await enrichTask(task);
  res.json(UpdateTaskResponse.parse(enriched));
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db.delete(tasksTable).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
