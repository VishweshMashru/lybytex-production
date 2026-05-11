import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { batches, departments } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const allBatches = await db.query.batches.findMany({
    where: (status && status !== "all") ? eq(batches.status, status) : undefined,
    with: { fabricType: true, batchIdType: true, currentDepartment: true },
    orderBy: [desc(batches.createdAt)],
  });
  return NextResponse.json(allBatches);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const { batchRef, batchIdTypeId, fabricTypeId, totalMeters, arrivalDate, supplierName, notes } = body;
  if (!batchRef || !batchIdTypeId || !fabricTypeId || !totalMeters)
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });

  const firstDept = await db.query.departments.findFirst({
    where: eq(departments.isActive, true),
    orderBy: (d, { asc }) => [asc(d.flowOrder)],
  });

  const batch = await db.insert(batches).values({
    id: randomUUID(), batchRef, batchIdTypeId, fabricTypeId,
    totalMeters,
    currentMeters: totalMeters, // starts equal to total
    arrivalDate: arrivalDate || null,
    supplierName: supplierName || null,
    currentDepartmentId: firstDept?.id ?? null,
    status: "active",
    phase: "pre_production",
    notes,
  }).returning();

  await logActivity({
    userId: session.user.id,
    action: "BATCH_CREATED",
    entity: "batch",
    entityId: batch[0].id,
    description: `Batch "${batchRef}" created — ${totalMeters}m from ${supplierName || "unknown supplier"}`,
    metadata: { batchRef, totalMeters, fabricTypeId, supplierName },
  });

  return NextResponse.json(batch[0]);
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  // Delete journey logs first then batch
  const { batchJourneyLogs } = await import("@/db/schema");
  await db.delete(batchJourneyLogs).where(eq(batchJourneyLogs.batchId, id));
  await db.delete(batches).where(eq(batches.id, id));

  await logActivity({
    userId: session.user.id,
    action: "BATCH_DELETED",
    entity: "batch",
    entityId: id,
    description: `Batch deleted`,
  });

  return NextResponse.json({ success: true });
}
