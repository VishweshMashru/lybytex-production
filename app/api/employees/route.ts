import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const all = await db.query.employees.findMany({
    with: { department: true, user: true },
    orderBy: [asc(employees.name)],
  });
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { name, phone, position, departmentId, employmentType, payType, payRate, dateJoined, notes, userId } = body;

  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const emp = await db.insert(employees).values({
    id: randomUUID(),
    name, phone, position,
    departmentId: departmentId || null,
    employmentType: employmentType || "permanent",
    payType: payType || "monthly",
    payRate: payRate || null,
    dateJoined: dateJoined || null,
    notes, status: "active",
    userId: userId || null,
  }).returning();

  return NextResponse.json(emp[0]);
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { id, ...fields } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const updated = await db.update(employees).set({ ...fields, updatedAt: new Date() }).where(eq(employees.id, id)).returning();
  return NextResponse.json(updated[0]);
}
