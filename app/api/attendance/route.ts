import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";
import { randomUUID } from "crypto";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const employeeId = searchParams.get("employeeId");
  const month = searchParams.get("month"); // YYYY-MM

  let records;

  if (date) {
    records = await db.query.attendance.findMany({
      where: eq(attendance.date, date),
      with: { employee: true },
    });
  } else if (employeeId && month) {
    // Get all attendance for an employee in a month
    const all = await db.query.attendance.findMany({
      where: eq(attendance.employeeId, employeeId),
      with: { employee: true },
    });
    records = all.filter(r => r.date.startsWith(month));
  } else if (employeeId) {
    records = await db.query.attendance.findMany({
      where: eq(attendance.employeeId, employeeId),
      with: { employee: true },
    });
  } else {
    records = await db.query.attendance.findMany({ with: { employee: true } });
  }

  return NextResponse.json(records);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { employeeId, date, status, notes, source } = body;

  if (!employeeId || !date) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  // Upsert — delete existing for same employee+date then insert
  await db.delete(attendance).where(
    and(eq(attendance.employeeId, employeeId), eq(attendance.date, date))
  );

  const record = await db.insert(attendance).values({
    id: randomUUID(),
    employeeId,
    date,
    status: status || "present",
    source: source || "manual",
    notes: notes || null,
    markedByUserId: session.user.id,
  }).returning();

  return NextResponse.json(record[0]);
}

// Bulk attendance for a date
export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (!u || !["admin", "supervisor"].includes(u.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { date, records } = body;
  // records: [{ employeeId, status, notes }]

  for (const r of records) {
    await db.delete(attendance).where(
      and(eq(attendance.employeeId, r.employeeId), eq(attendance.date, date))
    );
    await db.insert(attendance).values({
      id: randomUUID(),
      employeeId: r.employeeId,
      date,
      status: r.status,
      source: "manual",
      notes: r.notes || null,
      markedByUserId: session.user.id,
    });
  }

  return NextResponse.json({ success: true });
}
