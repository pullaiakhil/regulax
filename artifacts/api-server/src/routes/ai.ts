import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, aiMessagesTable, regulationsTable, tasksTable, branchesTable } from "@workspace/db";
import {
  SendAiMessageBody,
  SendAiMessageResponse,
  GetAiSuggestionsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateComplianceResponse(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("rbi") && (lower.includes("circular") || lower.includes("explain"))) {
    return "RBI circulars are regulatory directives issued by the Reserve Bank of India to all scheduled commercial banks. They cover areas including KYC norms, AML procedures, capital adequacy, and reporting requirements. Each circular has a compliance deadline and must be acknowledged by the designated compliance officer. I recommend reviewing the circular against your current policy framework and creating tasks for any gaps identified.";
  }
  if (lower.includes("branch") && (lower.includes("risk") || lower.includes("risky"))) {
    return "Based on current data, branches with compliance scores below 70% are flagged as critical risk. Key risk factors include: (1) Overdue KYC updates, (2) Pending AML transaction monitoring reviews, (3) Outstanding audit observations not addressed within 30 days. I recommend scheduling an immediate compliance review for all critical branches and escalating to the regional compliance head.";
  }
  if (lower.includes("delay") || lower.includes("deadline")) {
    return "Delays in regulatory compliance can have serious consequences. For RBI circulars, delays beyond the stipulated date may result in: (1) Monetary penalties ranging from ₹1 lakh to ₹1 crore per violation, (2) Enhanced supervisory scrutiny, (3) Adverse findings in the next regulatory inspection. I recommend immediately escalating any delayed tasks and documenting the reason for delay with a revised action plan.";
  }
  if (lower.includes("kyc") || lower.includes("know your customer")) {
    return "KYC (Know Your Customer) compliance requires banks to verify customer identity, assess risk profiles, and maintain updated records. Key requirements under RBI Master Direction include: (1) Periodic KYC update for high-risk customers every 2 years, (2) Low-risk customers every 10 years, (3) Medium-risk every 8 years. Non-compliance can trigger account freezing and regulatory penalties.";
  }
  if (lower.includes("aml") || lower.includes("anti-money laundering")) {
    return "AML compliance under the Prevention of Money Laundering Act (PMLA) requires banks to: (1) Monitor transactions above ₹10 lakh in cash, (2) File Suspicious Transaction Reports (STRs) with FIU-IND within 7 days of suspicion, (3) Maintain customer due diligence records for 5 years. Your current AML task queue has pending items that need immediate attention.";
  }
  if (lower.includes("audit")) {
    return "Audit observations must be addressed within the timeframe specified by the auditor — typically 30 to 90 days. A strong audit response includes: (1) Root cause analysis, (2) Corrective action taken, (3) Preventive measures implemented, (4) Evidence/proof of closure. Would you like me to generate an audit response pack for your pending observations?";
  }

  return `Thank you for your compliance query. Based on your question about "${message}", I can assist with regulatory interpretation, task prioritization, and risk assessment. For specific RBI circular analysis, AML rules clarification, or branch risk assessment, please provide more details and I'll generate a comprehensive compliance guidance note. Remember, all regulatory responses should be reviewed by your Chief Compliance Officer before implementation.`;
}

router.post("/ai/chat", async (req, res): Promise<void> => {
  const parsed = SendAiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db.insert(aiMessagesTable).values({ role: "user", content: parsed.data.message });

  const responseContent = generateComplianceResponse(parsed.data.message);
  const [assistantMsg] = await db.insert(aiMessagesTable).values({ role: "assistant", content: responseContent }).returning();

  res.json(SendAiMessageResponse.parse({
    id: assistantMsg.id,
    role: "assistant",
    content: responseContent,
    timestamp: assistantMsg.timestamp.toISOString(),
  }));
});

router.get("/ai/suggestions", async (_req, res): Promise<void> => {
  const [criticalTasks] = await db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(sql`${tasksTable.status} = 'escalated'`);
  const [criticalBranches] = await db.select({ count: sql<number>`count(*)::int` }).from(branchesTable).where(sql`${branchesTable.risk_level} = 'critical'`);
  const [overdueRegs] = await db.select({ count: sql<number>`count(*)::int` }).from(regulationsTable).where(sql`${regulationsTable.deadline} < NOW()::text AND ${regulationsTable.status} != 'expired'`);

  const suggestions = [
    {
      id: 1,
      title: "Review Escalated Tasks Immediately",
      description: `You have ${criticalTasks?.count ?? 0} escalated tasks requiring senior management attention. Delays may result in regulatory penalties.`,
      priority: "high" as const,
      category: "deadline" as const,
    },
    {
      id: 2,
      title: "Critical Branch Compliance Check",
      description: `${criticalBranches?.count ?? 0} branches are flagged as critical risk. Schedule immediate on-site compliance review.`,
      priority: "high" as const,
      category: "risk" as const,
    },
    {
      id: 3,
      title: "Q4 AML Transaction Monitoring",
      description: "Monthly AML suspicious transaction report filing deadline approaching. Ensure all STRs are submitted to FIU-IND.",
      priority: "medium" as const,
      category: "deadline" as const,
    },
    {
      id: 4,
      title: "KYC Refresh for High-Risk Customers",
      description: "Biennial KYC refresh due for 847 high-risk customers across all branches. Initiate bulk KYC update campaign.",
      priority: "medium" as const,
      category: "compliance_gap" as const,
    },
    {
      id: 5,
      title: "Compliance Officer Training",
      description: "RBI has issued new guidelines on digital lending. Schedule training session for all branch compliance officers.",
      priority: "low" as const,
      category: "process_improvement" as const,
    },
  ];

  res.json(GetAiSuggestionsResponse.parse(suggestions));
});

export default router;
