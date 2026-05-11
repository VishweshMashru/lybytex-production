import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { batches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { logActivity } from "@/lib/activity";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const { status, phase } = body;

  const updateData: any = {};
  if (status) updateData.status = status;
  if (phase) updateData.phase = phase;
  if (status === "completed") updateData.completedAt = new Date();

  const updated = await db.update(batches)
    .set(updateData)
    .where(eq(batches.id, id))
    .returning();

  await logActivity({
    userId: session.user.id,
    action: phase === "in_production" ? "BATCH_MOVED_TO_PRODUCTION" : "BATCH_STATUS_CHANGED",
    entity: "batch",
    entityId: id,
    description: phase === "in_production"
      ? `Batch "${updated[0]?.batchRef}" moved to factory floor`
      : `Batch "${updated[0]?.batchRef}" marked as ${status}`,
  });

  return NextResponse.json(updated[0]);
}
