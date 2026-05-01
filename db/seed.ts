import { db } from "../db";
import { departments, fabricTypes, taskTypes, batchIdTypes, user } from "../db/schema";
import { randomUUID } from "crypto";
import { auth } from "../lib/auth";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Departments in flow order
  const depts = [
    { name: "Laser Cutting", flowOrder: 1, isStoneFixing: false },
    { name: "Embroidery", flowOrder: 2, isStoneFixing: false },
    { name: "Stone Fixing", flowOrder: 3, isStoneFixing: true },
    { name: "QC", flowOrder: 4, isStoneFixing: false },
    { name: "Cutting", flowOrder: 5, isStoneFixing: false },
    { name: "Packing", flowOrder: 6, isStoneFixing: false },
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
  const tasks = ["Hot Fixing — Small Stones", "Hot Fixing — Big Stones", "Border Cutting", "Branding / Tagging"];
  for (const name of tasks) {
    await db.insert(taskTypes).values({ id: randomUUID(), name, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Task types seeded");

  // Batch ID types
  const idTypes = ["Challan No.", "Job Card", "Tag", "Custom"];
  for (const name of idTypes) {
    await db.insert(batchIdTypes).values({ id: randomUUID(), name, isActive: true }).onConflictDoNothing();
  }
  console.log("✓ Batch ID types seeded");

  // Admin account
  try {
    const res = await auth.api.signUpEmail({
      body: { name: "Admin", email: "admin@lybytex.com", password: "lybytex@admin123" },
    });
    await db.update(user).set({ role: "admin" }).where(eq(user.id, res.user.id));
    console.log("✓ Admin account created: admin@lybytex.com / lybytex@admin123");
  } catch {
    console.log("Admin account may already exist, skipping");
  }

  // Department accounts
  const deptAccounts = [
    { name: "Laser Cutting Dept", email: "laser@lybytex.com", password: "laser@123" },
    { name: "Embroidery Dept", email: "embroidery@lybytex.com", password: "embroidery@123" },
    { name: "Stone Fixing Dept", email: "stonefixing@lybytex.com", password: "stone@123" },
    { name: "QC Dept", email: "qc@lybytex.com", password: "qc@123" },
    { name: "Cutting Dept", email: "cutting@lybytex.com", password: "cutting@123" },
    { name: "Packing Dept", email: "packing@lybytex.com", password: "packing@123" },
  ];

  for (const acc of deptAccounts) {
    try {
      const res = await auth.api.signUpEmail({ body: acc });
      await db.update(user).set({ role: "department" }).where(eq(user.id, res.user.id));
      console.log(`✓ Dept account: ${acc.email} / ${acc.password}`);
    } catch {
      console.log(`Dept account ${acc.email} may already exist, skipping`);
    }
  }

  // Example stone worker
  try {
    const res = await auth.api.signUpEmail({
      body: { name: "Heena", email: "heena@lybytex.com", password: "heena@123" },
    });
    await db.update(user).set({ role: "stone_worker" }).where(eq(user.id, res.user.id));
    console.log("✓ Worker account: heena@lybytex.com / heena@123");
  } catch {
    console.log("Worker account may already exist, skipping");
  }

  console.log("\n✅ Seed complete!");
}

seed().catch(console.error).finally(() => process.exit(0));

// Supervisor accounts - Mullaram and Muslim
async function seedSupervisors() {
  const supervisors = [
    { name: "Mullaram", email: "mullaram@lybytex.com", password: "mullaram@123" },
    { name: "Muslim", email: "muslim@lybytex.com", password: "muslim@123" },
  ];
  for (const s of supervisors) {
    try {
      const res = await auth.api.signUpEmail({ body: s });
      await db.update(user).set({ role: "supervisor" }).where(eq(user.id, res.user.id));
      console.log(`✓ Supervisor: ${s.email} / ${s.password}`);
    } catch { console.log(`Supervisor ${s.email} may already exist, skipping`); }
  }
}
seedSupervisors().catch(console.error);
