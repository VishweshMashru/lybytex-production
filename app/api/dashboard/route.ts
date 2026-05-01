import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { handoffLogs, batches, workerReports, departments } from "@/db/schema";
import { eq, gte, sql, desc, asc } from "drizzle-orm";
import { getSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get("days") || "7");
  const since = new Date();
  since.setDate(since.getDate() - days);

  // Active batches per department
  const activeBatches = await db.query.batches.findMany({
    where: eq(batches.status, "active"),
    with: {
      currentDepartment: true,
      fabricType: true,
      batchIdType: true,
    },
    orderBy: [desc(batches.createdAt)],
  });

  // Dept throughput - pieces received per dept over period
  const deptThroughput = await db
    .select({
      deptId: handoffLogs.toDepartmentId,
      totalPieces: sql<number>`sum(${handoffLogs.piecesReceived})`,
      totalRework: sql<number>`sum(${handoffLogs.piecesRework})`,
      logCount: sql<number>`count(*)`,
    })
    .from(handoffLogs)
    .where(gte(handoffLogs.occurredAt, since))
    .groupBy(handoffLogs.toDepartmentId);

  // Daily output per dept (last N days)
  const dailyOutput = await db
    .select({
      date: sql<string>`DATE(${handoffLogs.occurredAt})`,
      deptId: handoffLogs.toDepartmentId,
      pieces: sql<number>`sum(${handoffLogs.piecesReceived})`,
    })
    .from(handoffLogs)
    .where(gte(handoffLogs.occurredAt, since))
    .groupBy(sql`DATE(${handoffLogs.occurredAt})`, handoffLogs.toDepartmentId)
    .orderBy(sql`DATE(${handoffLogs.occurredAt})`);

  // Funnel data - avg pieces at each dept stage
  const funnelData = await db
    .select({
      deptId: handoffLogs.toDepartmentId,
      avgPieces: sql<number>`avg(${handoffLogs.piecesReceived})`,
      avgRework: sql<number>`avg(${handoffLogs.piecesRework})`,
    })
    .from(handoffLogs)
    .where(gte(handoffLogs.occurredAt, since))
    .groupBy(handoffLogs.toDepartmentId);

  // Stone fixing worker summary for today
  const today = new Date().toISOString().split("T")[0];
  const workerSummary = await db.query.workerReports.findMany({
    where: eq(workerReports.reportDate, today),
    with: { worker: true, fabricType: true, taskType: true },
  });

  // Total batches stats
  const batchStats = await db
    .select({
      status: batches.status,
      count: sql<number>`count(*)`,
    })
    .from(batches)
    .groupBy(batches.status);

  // All depts for lookup
  const allDepts = await db.query.departments.findMany({
    where: eq(departments.isActive, true),
    orderBy: [asc(departments.flowOrder)],
  });

  return NextResponse.json({
    activeBatches,
    deptThroughput,
    dailyOutput,
    funnelData,
    workerSummary,
    batchStats,
    allDepts,
  });
}
