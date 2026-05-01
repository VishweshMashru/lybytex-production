import { NextResponse } from "next/server";
import { db } from "@/db";
import { batchIdTypes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const all = await db.query.batchIdTypes.findMany({ where: eq(batchIdTypes.isActive, true) });
  return NextResponse.json(all);
}
