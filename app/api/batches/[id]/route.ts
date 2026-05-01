import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { batches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin"].includes(u.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { status } = body;

  const updated = await db.update(batches)
    .set({
      status,
      completedAt: status === "completed" ? new Date() : null,
    })
    .where(eq(batches.id, id))
    .returning();

  return NextResponse.json(updated[0]);
}
