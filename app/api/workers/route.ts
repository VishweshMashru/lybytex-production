import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workers = await db.query.user.findMany({
    where: eq(user.role, "stone_worker"),
  });

  return NextResponse.json(workers);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, email, password } = await req.json();

  // Create via better-auth
  const newUser = await auth.api.signUpEmail({
    body: { name, email, password },
  });

  // Set role to stone_worker
  await db.update(user).set({ role: "stone_worker" }).where(eq(user.id, newUser.user.id));

  return NextResponse.json({ success: true });
}
