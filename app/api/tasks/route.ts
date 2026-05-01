import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { eq, desc, and, or } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const u = await getUserWithRole(session.user.id);
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "open";

  const allTasks = await db.query.tasks.findMany({
    where: status === "all" ? undefined : eq(tasks.status, status),
    with: { createdBy: true, assignedDept: true },
    orderBy: [desc(tasks.createdAt)],
  });

  // Filter by role — supervisors see tasks assigned to them or all
  // Department accounts see tasks assigned to their dept or all
  // Admin sees everything
  if (u?.role === "admin") return NextResponse.json(allTasks);

  const visible = allTasks.filter(t => {
    if (t.assignedTo === "all") return true;
    if (u?.role === "supervisor" && t.assignedTo === "supervisor") return true;
    if (u?.role === "department" && u.departmentId && t.assignedDeptId === u.departmentId) return true;
    return false;
  });

  return NextResponse.json(visible);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { title, description, urgency, assignedTo, assignedDeptId, dueDate } = body;
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const task = await db.insert(tasks).values({
    id: randomUUID(),
    title, description,
    urgency: urgency || "medium",
    assignedTo: assignedTo || "all",
    assignedDeptId: assignedDeptId || null,
    dueDate: dueDate || null,
    status: "open",
    createdByUserId: session.user.id,
  }).returning();

  await logActivity({
    userId: session.user.id,
    action: "TASK_CREATED",
    entity: "task",
    entityId: task[0].id,
    description: `Task "${title}" created with ${urgency || "medium"} urgency`,
  });

  return NextResponse.json(task[0]);
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, status, ...rest } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const u = await getUserWithRole(session.user.id);

  // Supervisors and dept accounts can only mark done — not edit
  if (u?.role !== "admin" && Object.keys(rest).length > 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await db.update(tasks).set({
    ...(status && { status }),
    ...(status === "done" && { completedAt: new Date() }),
    ...(u?.role === "admin" && rest),
    updatedAt: new Date(),
  }).where(eq(tasks.id, id)).returning();

  if (status === "done") {
    await logActivity({
      userId: session.user.id,
      action: "TASK_COMPLETED",
      entity: "task",
      entityId: id,
      description: `Task "${updated[0]?.title}" marked as done`,
    });
  }

  return NextResponse.json(updated[0]);
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  await db.delete(tasks).where(eq(tasks.id, id));
  return NextResponse.json({ success: true });
}
