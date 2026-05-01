import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { randomUUID } from "crypto";

export async function logActivity({
  userId,
  action,
  entity,
  entityId,
  description,
  metadata,
}: {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, any>;
}) {
  try {
    await db.insert(activityLog).values({
      id: randomUUID(),
      userId: userId || null,
      action,
      entity,
      entityId: entityId || null,
      description,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
  } catch (e) {
    // Never let logging break the main flow
    console.error("Failed to write activity log:", e);
  }
}
