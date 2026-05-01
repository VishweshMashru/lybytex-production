import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { departments } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const all = await db.query.departments.findMany({
    where: eq(departments.isActive, true),
    orderBy: [asc(departments.flowOrder)],
  });
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, flowOrder, isStoneFixing } = await req.json();
  const created = await db.insert(departments).values({
    id: randomUUID(),
    name,
    flowOrder,
    isStoneFixing: isStoneFixing || false,
    isActive: true,
  }).returning();
  return NextResponse.json(created[0]);
}
