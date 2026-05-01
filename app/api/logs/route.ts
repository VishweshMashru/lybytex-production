import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { activityLog, handoffLogs } from "@/db/schema";
import { desc, eq, lt, and, or } from "drizzle-orm";
import { getSession, getUserWithRole } from "@/lib/session";

const PAGE_SIZE = 20;

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await getUserWithRole(session.user.id);
  if (u?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "activity"; // activity | production
  const cursor = searchParams.get("cursor"); // last createdAt for pagination

  if (type === "activity") {
    const where = cursor
      ? lt(activityLog.createdAt, new Date(cursor))
      : undefined;

    const logs = await db.query.activityLog.findMany({
      where,
      with: { user: true },
      orderBy: [desc(activityLog.createdAt)],
      limit: PAGE_SIZE + 1,
    });

    const hasMore = logs.length > PAGE_SIZE;
    const items = hasMore ? logs.slice(0, PAGE_SIZE) : logs;
    const nextCursor = hasMore ? items[items.length - 1].createdAt.toISOString() : null;

    return NextResponse.json({ items, nextCursor, hasMore });
  }

  // Production logs — handoff_logs with full context
  if (type === "production") {
    const where = cursor
      ? lt(handoffLogs.createdAt, new Date(cursor))
      : undefined;

    const logs = await db.query.handoffLogs.findMany({
      where,
      with: {
        batch: { with: { fabricType: true } },
        fromDepartment: true,
        toDepartment: true,
        loggedBy: true,
      },
      orderBy: [desc(handoffLogs.createdAt)],
      limit: PAGE_SIZE + 1,
    });

    const hasMore = logs.length > PAGE_SIZE;
    const items = hasMore ? logs.slice(0, PAGE_SIZE) : logs;
    const nextCursor = hasMore ? items[items.length - 1].createdAt.toISOString() : null;

    return NextResponse.json({ items, nextCursor, hasMore });
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}
