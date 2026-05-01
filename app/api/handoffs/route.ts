import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { handoffLogs, batches } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/session";
import { randomUUID } from "crypto";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const batchId = searchParams.get("batchId");
  const logs = await db.query.handoffLogs.findMany({
    where: batchId ? eq(handoffLogs.batchId, batchId) : undefined,
    with: { batch: true, fromDepartment: true, toDepartment: true, loggedBy: true },
    orderBy: [desc(handoffLogs.occurredAt)],
  });
  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { batchId, fromDepartmentId, toDepartmentId, piecesReceived, piecesRework, notes, occurredAt } = body;
  if (!batchId || !toDepartmentId || !piecesReceived)
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });

  const log = await db.insert(handoffLogs).values({
    id: randomUUID(), batchId,
    fromDepartmentId: fromDepartmentId || null,
    toDepartmentId, piecesReceived,
    piecesRework: piecesRework || 0,
    notes, loggedByUserId: session.user.id,
    occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
  }).returning();

  await db.update(batches).set({ currentDepartmentId: toDepartmentId }).where(eq(batches.id, batchId));

  // Get dept names for log description
  const batch = await db.query.batches.findFirst({ where: eq(batches.id, batchId) });
  await logActivity({
    userId: session.user.id,
    action: "HANDOFF_LOGGED",
    entity: "handoff",
    entityId: log[0].id,
    description: `${piecesReceived} pieces handed off to department${piecesRework > 0 ? `, ${piecesRework} for rework` : ""}`,
    metadata: { batchId, batchRef: batch?.batchRef, piecesReceived, piecesRework, toDepartmentId },
  });

  return NextResponse.json(log[0]);
}
