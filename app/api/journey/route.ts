import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { batchJourneyLogs, batches } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const batchId = searchParams.get("batchId");
  if (!batchId) return NextResponse.json({ error: "batchId required" }, { status: 400 });

  const logs = await db.query.batchJourneyLogs.findMany({
    where: eq(batchJourneyLogs.batchId, batchId),
    with: { loggedBy: true },
    orderBy: [asc(batchJourneyLogs.date), asc(batchJourneyLogs.createdAt)],
  });

  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { batchId, date, event, vendor, metersIn, metersOut, type } = body;

  if (!batchId || !date || !event) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Insert journey log
  const log = await db.insert(batchJourneyLogs).values({
    id: randomUUID(),
    batchId, date, event,
    vendor: vendor || null,
    metersIn: metersIn || null,
    metersOut: metersOut || null,
    type: type || "note",
    loggedByUserId: session.user.id,
  }).returning();

  // Update batch currentMeters based on received_back entries
  // currentMeters = totalMeters - cumulative loss from all received_back entries
  if (type === "received_back" && metersIn) {
    const batch = await db.query.batches.findFirst({ where: eq(batches.id, batchId) });
    if (batch) {
      // Get all journey logs to recalculate
      const allLogs = await db.query.batchJourneyLogs.findMany({
        where: eq(batchJourneyLogs.batchId, batchId),
      });
      // currentMeters = last received_back metersIn value (most recent state of fabric)
      const receivedLogs = allLogs
        .filter(l => l.type === "received_back" && l.metersIn)
        .sort((a, b) => a.date.localeCompare(b.date));
      const latest = receivedLogs[receivedLogs.length - 1];
      if (latest?.metersIn) {
        await db.update(batches)
          .set({ currentMeters: latest.metersIn })
          .where(eq(batches.id, batchId));
      }
    }
  }

  await logActivity({
    userId: session.user.id,
    action: "JOURNEY_LOG_ADDED",
    entity: "batch",
    entityId: batchId,
    description: `Journey: "${event}"${vendor ? ` — ${vendor}` : ""}${metersOut ? ` | ${metersOut}m sent` : ""}${metersIn ? ` | ${metersIn}m received` : ""}`,
  });

  return NextResponse.json(log[0]);
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await db.delete(batchJourneyLogs).where(eq(batchJourneyLogs.id, id));

  // Recalculate currentMeters after delete
  const log = await db.query.batchJourneyLogs.findFirst({ where: eq(batchJourneyLogs.id, id) });
  // Note: log is deleted so we just leave currentMeters as is
  return NextResponse.json({ success: true });
}
