import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "../db";
import { departments, fabricTypes, taskTypes, batchIdTypes, user } from "../db/schema";
import { randomUUID } from "crypto";
import { auth } from "../lib/auth";
import { eq } from "drizzle-orm";

// ── Change these before seeding ──────────────────────────
const ADMIN_PASSWORD      = "Lybytex@060375";
const SUPERVISOR_PASSWORD = "Lybtyex@2026";
// ─────────────────────────────────────────────────────────

async function seed() {
  console.log("Seeding database...");

  // Departments
  const depts = [
    { name: "Laser Cutting", flowOrder: 1, isStoneFixing: false },
    { name: "Embroidery",    flowOrder: 2, isStoneFixing: false },
    { name: "Stone Fixing",  flowOrder: 3, isStoneFixing: true  },
    { name: "QC",            flowOrder: 4, isStoneFixing: false },
    { name: "Cutting",       flowOrder: 5, isStoneFixing: false },
    { name: "Packing",       flowOrder: 6, isStoneFixing: false },
  ];
  for (const d of depts) {
    await db.insert(departments).values({ id: randomUUID(), ...d, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Departments seeded");

  // Fabric types
  const fabrics = ["Desobo Duku", "Korean Coded", "Kente", "Brissi", "Plain Voile"];
  for (const name of fabrics) {
    await db.insert(fabricTypes).values({ id: randomUUID(), name, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Fabric types seeded");

  // Stone fixing task types
  const stoneTasks = [
    "Hot Fixing — Small Stones",
    "Hot Fixing — Big Stones",
    "Border Cutting",
    "Branding / Tagging",
  ];
  for (const name of stoneTasks) {
    await db.insert(taskTypes).values({ id: randomUUID(), name, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Task types seeded");

  // Batch ID types
  const idTypes = ["Challan No.", "Job Card", "Tag", "Custom"];
  for (const name of idTypes) {
    await db.insert(batchIdTypes).values({ id: randomUUID(), name, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Batch ID types seeded");

  // Admin
  try {
    const res = await auth.api.signUpEmail({
      body: { name: "Admin", email: "lybytexindiavishwesh@gmail.com", password: ADMIN_PASSWORD },
    });
    await db.update(user).set({ role: "admin" }).where(eq(user.id, res.user.id));
    console.log(`✓ Admin: lybytexindiavishwesh@gmail.com / ${ADMIN_PASSWORD}`);
  } catch {
    console.log("Admin account may already exist, skipping");
  }

  // Supervisors
  const supervisors = [
    { name: "Supervisor 1", email: "lybytex1@gmail.com" },
    { name: "Supervisor 2", email: "lybytex2@gmail.com" },
    { name: "Supervisor 3", email: "lybytex3@gmail.com" },
  ];
  for (const s of supervisors) {
    try {
      const res = await auth.api.signUpEmail({
        body: { name: s.name, email: s.email, password: SUPERVISOR_PASSWORD },
      });
      await db.update(user).set({ role: "supervisor" }).where(eq(user.id, res.user.id));
      console.log(`✓ Supervisor: ${s.email} / ${SUPERVISOR_PASSWORD}`);
    } catch {
      console.log(`${s.email} may already exist, skipping`);
    }
  }

  console.log("\n✅ Seed complete!");
  console.log("Remember to change passwords after first login.");
}

seed().catch(console.error).finally(() => process.exit(0));
