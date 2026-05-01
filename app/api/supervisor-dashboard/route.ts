import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workerReports, attendance, employees } from "@/db/schema";
import { eq, gte, sql, and } from "drizzle-orm";
import { getSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = new Date().toISOString().split("T")[0];

  // Get all active stone workers from employees
  const stoneWorkers = await db.query.employees.findMany({
    where: (e, { and, eq, or }) => and(
      eq(e.status, "active"),
    ),
    with: { user: true },
  });
  const activeStoneWorkers = stoneWorkers.filter(e =>
    e.position?.toLowerCase().includes("stone") || e.user?.role === "stone_worker"
  );

  // Today's reports
  const todayReports = await db.query.workerReports.findMany({
    where: eq(workerReports.reportDate, today),
    with: { worker: true, fabricType: true, taskType: true },
  });

  // Today's attendance
  const todayAttendance = await db.query.attendance.findMany({
    where: eq(attendance.date, today),
    with: { employee: true },
  });

  // This week's daily output (last 7 days)
  const since = new Date();
  since.setDate(since.getDate() - 6);
  const weeklyOutput = await db
    .select({
      date: sql<string>`DATE(${workerReports.createdAt})`,
      pieces: sql<number>`sum(${workerReports.piecesCount})`,
    })
    .from(workerReports)
    .where(gte(workerReports.createdAt, since))
    .groupBy(sql`DATE(${workerReports.createdAt})`)
    .orderBy(sql`DATE(${workerReports.createdAt})`);

  // This week's worker totals (leaderboard)
  const weeklyWorkerTotals = await db
    .select({
      workerId: workerReports.workerId,
      totalPieces: sql<number>`sum(${workerReports.piecesCount})`,
    })
    .from(workerReports)
    .where(gte(workerReports.createdAt, since))
    .groupBy(workerReports.workerId);

  // Enrich leaderboard with names
  const allWorkerUsers = await db.query.user.findMany({
    where: (u, { eq }) => eq(u.role, "stone_worker"),
  });
  const workerMap: Record<string, string> = {};
  allWorkerUsers.forEach(u => { workerMap[u.id] = u.name; });

  const leaderboard = weeklyWorkerTotals
    .map(row => ({ name: workerMap[row.workerId] || "Unknown", pieces: Number(row.totalPieces) }))
    .sort((a, b) => b.pieces - a.pieces);

  // Who reported today (by user id)
  const reportedUserIds = new Set(todayReports.map(r => r.workerId));

  // Present workers who haven't reported
  const presentEmpIds = new Set(
    todayAttendance.filter(a => a.status === "present" || a.status === "half_day").map(a => a.employeeId)
  );

  const missingReports = activeStoneWorkers.filter(e =>
    e.userId && presentEmpIds.has(e.id) && !reportedUserIds.has(e.userId!)
  );

  return NextResponse.json({
    today,
    activeStoneWorkers: activeStoneWorkers.length,
    presentCount: todayAttendance.filter(a => a.status === "present").length,
    halfDayCount: todayAttendance.filter(a => a.status === "half_day").length,
    absentCount: todayAttendance.filter(a => a.status === "absent").length,
    totalPiecesToday: todayReports.reduce((sum, r) => sum + r.piecesCount, 0),
    reportedCount: new Set(todayReports.map(r => r.workerId)).size,
    missingReports: missingReports.map(e => e.name),
    weeklyOutput: weeklyOutput.map(row => ({
      date: new Date(row.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      pieces: Number(row.pieces),
    })),
    leaderboard,
    todayAttendance,
    activeStoneWorkersList: activeStoneWorkers,
  });
}
