import { Router, type IRouter } from "express";
import { eq, and, lt, sql } from "drizzle-orm";
import { db, notificationsTable, tasksTable, branchesTable } from "@workspace/db";
import {
  ListNotificationsResponse,
  MarkNotificationReadParams,
  DeleteNotificationParams,
  GenerateNotificationsResponse,
  MarkAllNotificationsReadResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// GET /notifications
router.get("/notifications", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(notificationsTable)
    .orderBy(sql`${notificationsTable.created_at} DESC`)
    .limit(50);

  res.json(
    ListNotificationsResponse.parse(
      rows.map((n) => ({ ...n, created_at: n.created_at instanceof Date ? n.created_at.toISOString() : n.created_at }))
    )
  );
});

// POST /notifications/generate — idempotent, creates only new alerts
router.post("/notifications/generate", async (_req, res): Promise<void> => {
  const today = new Date();
  const in3Days = new Date(today);
  in3Days.setDate(today.getDate() + 3);
  const todayStr = today.toISOString().split("T")[0];
  const in3DaysStr = in3Days.toISOString().split("T")[0];

  let count = 0;

  // --- Deadline approaching: tasks with due_date between today and today+3, not completed ---
  const upcomingTasks = await db
    .select()
    .from(tasksTable)
    .where(
      sql`${tasksTable.due_date} IS NOT NULL
        AND ${tasksTable.due_date} >= ${todayStr}
        AND ${tasksTable.due_date} <= ${in3DaysStr}
        AND ${tasksTable.status} NOT IN ('completed')`
    );

  for (const task of upcomingTasks) {
    const exists = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.type, "deadline_approaching"),
          eq(notificationsTable.related_task_id, task.id)
        )
      );
    if (exists.length === 0) {
      const daysLeft = Math.ceil(
        (new Date(task.due_date!).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      await db.insert(notificationsTable).values({
        type: "deadline_approaching",
        title: `Deadline in ${daysLeft} day${daysLeft !== 1 ? "s" : ""}`,
        message: `"${task.title}" is due on ${task.due_date}. Current status: ${task.status.replace("_", " ")}.`,
        related_task_id: task.id,
      });
      count++;
    }
  }

  // --- Overdue tasks: due_date < today, not completed ---
  const overdueTasks = await db
    .select()
    .from(tasksTable)
    .where(
      sql`${tasksTable.due_date} IS NOT NULL
        AND ${tasksTable.due_date} < ${todayStr}
        AND ${tasksTable.status} NOT IN ('completed')`
    );

  for (const task of overdueTasks) {
    const exists = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.type, "deadline_approaching"),
          eq(notificationsTable.related_task_id, task.id)
        )
      );
    if (exists.length === 0) {
      const daysOver = Math.ceil(
        (today.getTime() - new Date(task.due_date!).getTime()) / (1000 * 60 * 60 * 24)
      );
      await db.insert(notificationsTable).values({
        type: "deadline_approaching",
        title: `Overdue by ${daysOver} day${daysOver !== 1 ? "s" : ""}`,
        message: `"${task.title}" was due on ${task.due_date} and has not been completed.`,
        related_task_id: task.id,
      });
      count++;
    }
  }

  // --- Branch critical risk ---
  const criticalBranches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.risk_level, "critical"));

  for (const branch of criticalBranches) {
    const exists = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.type, "branch_critical"),
          eq(notificationsTable.related_branch_id, branch.id)
        )
      );
    if (exists.length === 0) {
      await db.insert(notificationsTable).values({
        type: "branch_critical",
        title: `Critical Risk: ${branch.name}`,
        message: `${branch.name}, ${branch.city} has a compliance score of ${branch.compliance_score.toFixed(0)}% with ${branch.pending_tasks} pending tasks.`,
        related_branch_id: branch.id,
      });
      count++;
    }
  }

  // --- Escalated tasks ---
  const escalatedTasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.status, "escalated"));

  for (const task of escalatedTasks) {
    const exists = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.type, "task_escalated"),
          eq(notificationsTable.related_task_id, task.id)
        )
      );
    if (exists.length === 0) {
      await db.insert(notificationsTable).values({
        type: "task_escalated",
        title: `Escalated: ${task.title}`,
        message: `This task has been escalated and requires immediate attention. Priority: ${task.priority}.`,
        related_task_id: task.id,
      });
      count++;
    }
  }

  res.json(GenerateNotificationsResponse.parse({ count }));
});

// PATCH /notifications/read-all — must be before /:id routes
router.patch("/notifications/read-all", async (_req, res): Promise<void> => {
  const result = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.read, false))
    .returning({ id: notificationsTable.id });

  res.json(MarkAllNotificationsReadResponse.parse({ count: result.length }));
});

// PATCH /notifications/:id/read
router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const params = MarkNotificationReadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  res.json({
    ...updated,
    created_at: updated.created_at instanceof Date ? updated.created_at.toISOString() : updated.created_at,
  });
});

// DELETE /notifications/:id
router.delete("/notifications/:id", async (req, res): Promise<void> => {
  const params = DeleteNotificationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(notificationsTable)
    .where(eq(notificationsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
