import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, regulationsTable, tasksTable, branchesTable } from "@workspace/db";
import {
  GetDashboardMetricsResponse,
  GetComplianceTrendResponse,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/metrics", async (_req, res): Promise<void> => {
  const [regsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(regulationsTable).where(eq(regulationsTable.status, "active"));
  const [pendingTasksCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.status, "pending"));
  const [inProgressCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.status, "in_progress"));
  const [waitingProofCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.status, "waiting_proof"));
  const [escalatedCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.status, "escalated"));
  const [completedCount] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.status, "completed"));
  const [highRiskBranches] = await db.select({ count: sql<number>`count(*)::int` }).from(branchesTable).where(eq(branchesTable.risk_level, "critical"));
  const [totalBranches] = await db.select({ count: sql<number>`count(*)::int` }).from(branchesTable);

  const totalActiveTasks = (pendingTasksCount?.count ?? 0) + (inProgressCount?.count ?? 0) + (waitingProofCount?.count ?? 0);
  const totalTasks = totalActiveTasks + (completedCount?.count ?? 0) + (escalatedCount?.count ?? 0);
  const compliance_score = totalTasks > 0
    ? Math.round(((completedCount?.count ?? 0) / totalTasks) * 100)
    : 94;

  const metrics = {
    compliance_score,
    pending_tasks: (pendingTasksCount?.count ?? 0) + (inProgressCount?.count ?? 0),
    active_regulations: regsCount?.count ?? 0,
    high_risk_branches: highRiskBranches?.count ?? 0,
    upcoming_deadlines: waitingProofCount?.count ?? 0,
    overdue_tasks: escalatedCount?.count ?? 0,
    completed_tasks_this_month: completedCount?.count ?? 0,
    total_branches: totalBranches?.count ?? 0,
  };

  res.json(GetDashboardMetricsResponse.parse(metrics));
});

router.get("/dashboard/trend", async (_req, res): Promise<void> => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();
  const trend = months.slice(0, now.getMonth() + 1).map((month, i) => ({
    month,
    score: 72 + Math.round((i / (now.getMonth() + 1)) * 22) + Math.floor(Math.random() * 5),
    tasks_completed: 8 + Math.floor(Math.random() * 12),
    regulations_added: 2 + Math.floor(Math.random() * 5),
  }));

  res.json(GetComplianceTrendResponse.parse(trend));
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const recentTasks = await db.select().from(tasksTable).orderBy(sql`${tasksTable.updated_at} DESC`).limit(4);
  const recentRegs = await db.select().from(regulationsTable).orderBy(sql`${regulationsTable.created_at} DESC`).limit(3);

  let idCounter = 1;
  const activity = [
    ...recentTasks.map(t => ({
      id: idCounter++,
      type: t.status === "escalated" ? "task_escalated" as const : t.status === "completed" ? "task_completed" as const : "task_completed" as const,
      title: t.status === "escalated" ? `Task Escalated: ${t.title}` : t.status === "completed" ? `Task Completed: ${t.title}` : `Task Updated: ${t.title}`,
      description: t.description ?? `Priority: ${t.priority}`,
      timestamp: t.updated_at.toISOString(),
      severity: t.status === "escalated" ? "critical" as const : t.priority === "high" || t.priority === "critical" ? "warning" as const : "info" as const,
    })),
    ...recentRegs.map(r => ({
      id: idCounter++,
      type: "regulation_added" as const,
      title: `New Regulation: ${r.circular_number}`,
      description: r.title,
      timestamp: r.created_at.toISOString(),
      severity: r.risk_level === "critical" ? "critical" as const : r.risk_level === "high" ? "warning" as const : "info" as const,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 7);

  res.json(GetRecentActivityResponse.parse(activity));
});

export default router;
