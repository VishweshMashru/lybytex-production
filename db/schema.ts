import { pgTable, text, integer, timestamp, boolean, real, pgEnum } from "drizzle-orm/pg-core";

// Better Auth required tables
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  role: text("role").notNull().default("department"), // admin | department | stone_worker
  departmentId: text("department_id"), // which dept this account belongs to (null for admin)
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

// ---- App tables ----

// Configurable departments (ordered by flow position)
export const departments = pgTable("departments", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  flowOrder: integer("flow_order").notNull(), // 1=Laser Cutting, 2=Embroidery, etc.
  isStoneFixing: boolean("is_stone_fixing").notNull().default(false), // special flag
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Batch ID type config (challan, job card, tag, etc.)
export const batchIdTypes = pgTable("batch_id_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // e.g. "Challan No.", "Job Card", "Tag"
  isActive: boolean("is_active").notNull().default(true),
});

// Fabric types (Desobo Duku, Korean Coded, Kente, etc.)
export const fabricTypes = pgTable("fabric_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Stone fixing task types (Hot Fixing Small, Hot Fixing Big, Border Cutting, Branding)
export const taskTypes = pgTable("task_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Production batches
export const batches = pgTable("batches", {
  id: text("id").primaryKey(),
  batchRef: text("batch_ref").notNull(), // the actual challan no / job card value
  batchIdTypeId: text("batch_id_type_id").notNull().references(() => batchIdTypes.id),
  fabricTypeId: text("fabric_type_id").notNull().references(() => fabricTypes.id),
  totalPieces: integer("total_pieces").notNull(),
  currentDepartmentId: text("current_department_id").references(() => departments.id),
  status: text("status").notNull().default("active"), // active | completed | on_hold
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Department handoff logs — receiver logs when they accept pieces from previous dept
export const handoffLogs = pgTable("handoff_logs", {
  id: text("id").primaryKey(),
  batchId: text("batch_id").notNull().references(() => batches.id),
  fromDepartmentId: text("from_department_id").references(() => departments.id), // null = first entry (incoming fabric)
  toDepartmentId: text("to_department_id").notNull().references(() => departments.id),
  piecesReceived: integer("pieces_received").notNull(),
  piecesRework: integer("pieces_rework").notNull().default(0),
  notes: text("notes"),
  loggedByUserId: text("logged_by_user_id").notNull().references(() => user.id),
  occurredAt: timestamp("occurred_at").notNull(), // actual time (manual override or auto)
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Stone fixing individual worker daily reports
export const workerReports = pgTable("worker_reports", {
  id: text("id").primaryKey(),
  workerId: text("worker_id").notNull().references(() => user.id),
  fabricTypeId: text("fabric_type_id").notNull().references(() => fabricTypes.id),
  taskTypeId: text("task_type_id").notNull().references(() => taskTypes.id),
  piecesCount: integer("pieces_count").notNull(),
  reportDate: text("report_date").notNull(), // YYYY-MM-DD string, easy to group by day
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// --- Relations ---
import { relations } from "drizzle-orm";

export const batchesRelations = relations(batches, ({ one, many }) => ({
  fabricType: one(fabricTypes, { fields: [batches.fabricTypeId], references: [fabricTypes.id] }),
  batchIdType: one(batchIdTypes, { fields: [batches.batchIdTypeId], references: [batchIdTypes.id] }),
  currentDepartment: one(departments, { fields: [batches.currentDepartmentId], references: [departments.id] }),
  handoffLogs: many(handoffLogs),
}));

export const handoffLogsRelations = relations(handoffLogs, ({ one }) => ({
  batch: one(batches, { fields: [handoffLogs.batchId], references: [batches.id] }),
  fromDepartment: one(departments, { fields: [handoffLogs.fromDepartmentId], references: [departments.id], relationName: "from" }),
  toDepartment: one(departments, { fields: [handoffLogs.toDepartmentId], references: [departments.id], relationName: "to" }),
  loggedBy: one(user, { fields: [handoffLogs.loggedByUserId], references: [user.id] }),
}));

export const workerReportsRelations = relations(workerReports, ({ one }) => ({
  worker: one(user, { fields: [workerReports.workerId], references: [user.id] }),
  fabricType: one(fabricTypes, { fields: [workerReports.fabricTypeId], references: [fabricTypes.id] }),
  taskType: one(taskTypes, { fields: [workerReports.taskTypeId], references: [taskTypes.id] }),
}));

// Employee records (everyone in the factory)
export const employees = pgTable("employees", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  position: text("position"), // free text: supervisor, stone-worker, accountant, etc.
  departmentId: text("department_id").references(() => departments.id),
  employmentType: text("employment_type").notNull().default("permanent"), // permanent | daily_wage | contract
  payType: text("pay_type").notNull().default("monthly"), // monthly | daily
  payRate: real("pay_rate"), // ₹ amount (monthly salary or daily rate)
  dateJoined: text("date_joined"), // YYYY-MM-DD
  status: text("status").notNull().default("active"), // active | inactive
  notes: text("notes"),
  userId: text("user_id").references(() => user.id), // linked app account if they have one
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Attendance records
export const attendance = pgTable("attendance", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").notNull().references(() => employees.id),
  date: text("date").notNull(), // YYYY-MM-DD
  status: text("status").notNull().default("present"), // present | absent | half_day
  source: text("source").notNull().default("manual"), // manual | auto (from worker report)
  notes: text("notes"),
  markedByUserId: text("marked_by_user_id").references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const employeesRelations = relations(employees, ({ one, many }) => ({
  department: one(departments, { fields: [employees.departmentId], references: [departments.id] }),
  user: one(user, { fields: [employees.userId], references: [user.id] }),
  attendance: many(attendance),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, { fields: [attendance.employeeId], references: [employees.id] }),
  markedBy: one(user, { fields: [attendance.markedByUserId], references: [user.id] }),
}));

// Activity log — tracks all significant actions in the app
export const activityLog = pgTable("activity_log", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(), // e.g. BATCH_CREATED, HANDOFF_LOGGED, EMPLOYEE_ADDED
  entity: text("entity").notNull(), // e.g. batch, employee, handoff
  entityId: text("entity_id"),
  description: text("description").notNull(),
  metadata: text("metadata"), // JSON string for extra context
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  user: one(user, { fields: [activityLog.userId], references: [user.id] }),
}));

// Task/Notice board
export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  urgency: text("urgency").notNull().default("medium"), // low | medium | urgent
  assignedTo: text("assigned_to"), // "supervisor" | "department:{id}" | "all"
  assignedDeptId: text("assigned_dept_id").references(() => departments.id),
  status: text("status").notNull().default("open"), // open | done
  createdByUserId: text("created_by_user_id").notNull().references(() => user.id),
  dueDate: text("due_date"), // YYYY-MM-DD optional
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const tasksRelations = relations(tasks, ({ one }) => ({
  createdBy: one(user, { fields: [tasks.createdByUserId], references: [user.id] }),
  assignedDept: one(departments, { fields: [tasks.assignedDeptId], references: [departments.id] }),
}));
