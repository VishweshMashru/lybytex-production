import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const workers = await db.query.user.findMany({
    where: eq(user.role, "stone_worker"),
  });
  return NextResponse.json(workers);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, email, password } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email and password required" }, { status: 400 });
  }

  try {
    const newUser = await auth.api.signUpEmail({ body: { name, email, password } });
    await db.update(user).set({ role: "stone_worker" }).where(eq(user.id, newUser.user.id));

    await logActivity({
      userId: session.user.id,
      action: "WORKER_CREATED",
      entity: "user",
      entityId: newUser.user.id,
      description: `Stone worker "${name}" account created`,
    });

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to create account" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, status } = await req.json();
  if (!id || !status) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  // status here means account active/inactive stored in a custom field
  // We'll repurpose role field — active = stone_worker, inactive = stone_worker_inactive
  const newRole = status === "active" ? "stone_worker" : "stone_worker_inactive";
  await db.update(user).set({ role: newRole }).where(eq(user.id, id));

  await logActivity({
    userId: session.user.id,
    action: "WORKER_STATUS_CHANGED",
    entity: "user",
    entityId: id,
    description: `Worker account ${status === "active" ? "activated" : "deactivated"}`,
  });

  return NextResponse.json({ success: true });
}
