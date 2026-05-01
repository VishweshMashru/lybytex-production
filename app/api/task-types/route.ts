import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { taskTypes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const all = await db.query.taskTypes.findMany({ where: eq(taskTypes.isActive, true) });
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name } = await req.json();
  const created = await db.insert(taskTypes).values({ id: randomUUID(), name, isActive: true }).returning();
  return NextResponse.json(created[0]);
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await db.update(taskTypes).set({ isActive: false }).where(eq(taskTypes.id, id));
  return NextResponse.json({ success: true });
}
