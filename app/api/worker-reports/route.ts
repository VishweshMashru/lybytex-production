import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workerReports } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/session";
import { randomUUID } from "crypto";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const workerId = searchParams.get("workerId");

  let query = db.query.workerReports.findMany({
    where: date ? eq(workerReports.reportDate, date) : workerId ? eq(workerReports.workerId, workerId) : undefined,
    with: {
      worker: true,
      fabricType: true,
      taskType: true,
    },
    orderBy: [desc(workerReports.createdAt)],
  });

  const reports = await query;
  return NextResponse.json(reports);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { entries, reportDate } = body;
  // entries: [{ fabricTypeId, taskTypeId, piecesCount, notes }]

  if (!entries || !Array.isArray(entries) || entries.length === 0) {
    return NextResponse.json({ error: "No entries provided" }, { status: 400 });
  }

  const today = reportDate || new Date().toISOString().split("T")[0];

  const created = await db.insert(workerReports).values(
    entries.map((e: any) => ({
      id: randomUUID(),
      workerId: session.user.id,
      fabricTypeId: e.fabricTypeId,
      taskTypeId: e.taskTypeId,
      piecesCount: e.piecesCount,
      reportDate: today,
      notes: e.notes || null,
    }))
  ).returning();

  return NextResponse.json(created);
}
