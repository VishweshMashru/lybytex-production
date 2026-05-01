import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  const u = await db.query.user.findFirst({ where: eq(user.id, session.user.id) });
  if (!u || u.role !== "admin") throw new Error("Forbidden");
  return { session, user: u };
}

export async function getUserWithRole(userId: string) {
  return db.query.user.findFirst({ where: eq(user.id, userId) });
}
