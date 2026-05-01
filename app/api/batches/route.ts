import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { batches, departments } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/session";
import { randomUUID } from "crypto";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const allBatches = await db.query.batches.findMany({
    where: status ? eq(batches.status, status) : undefined,
    with: { fabricType: true, batchIdType: true, currentDepartment: true },
    orderBy: [desc(batches.createdAt)],
  });
  return NextResponse.json(allBatches);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { batchRef, batchIdTypeId, fabricTypeId, totalPieces, notes } = body;
  if (!batchRef || !batchIdTypeId || !fabricTypeId || !totalPieces)
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });

  const firstDept = await db.query.departments.findFirst({
    where: eq(departments.isActive, true),
    orderBy: (d, { asc }) => [asc(d.flowOrder)],
  });

  const batch = await db.insert(batches).values({
    id: randomUUID(), batchRef, batchIdTypeId, fabricTypeId,
    totalPieces, currentDepartmentId: firstDept?.id ?? null,
    status: "active", notes,
  }).returning();

  await logActivity({
    userId: session.user.id,
    action: "BATCH_CREATED",
    entity: "batch",
    entityId: batch[0].id,
    description: `Batch "${batchRef}" created with ${totalPieces} pieces`,
    metadata: { batchRef, totalPieces, fabricTypeId },
  });

  return NextResponse.json(batch[0]);
}
