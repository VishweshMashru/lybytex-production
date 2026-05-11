import { pgTable, text, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── Better Auth tables ────────────────────────────────────────────────────────

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  role: text("role").notNull().default("department"),
  departmentId: text("department_id"),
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

// ── App tables ────────────────────────────────────────────────────────────────

export const departments = pgTable("departments", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  flowOrder: integer("flow_order").notNull(),
  isStoneFixing: boolean("is_stone_fixing").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const batchIdTypes = pgTable("batch_id_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const fabricTypes = pgTable("fabric_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taskTypes = pgTable("task_types", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const batches = pgTable("batches", {
  id: text("id").primaryKey(),
  batchRef: text("batch_ref").notNull(),
  batchIdTypeId: text("batch_id_type_id").notNull().references(() => batchIdTypes.id),
  fabricTypeId: text("fabric_type_id").notNull().references(() => fabricTypes.id),
  totalMeters: integer("total_meters").notNull(),
  currentDepartmentId: text("current_department_id").references(() => departments.id),
  phase: text("phase").notNull().default("pre_production"), // pre_production | in_production | completed
  status: text("status").notNull().default("active"),
  arrivalDate: text("arrival_date"), // YYYY-MM-DD when grey fabric physically arrived
  supplierName: text("supplier_name"), // who supplied the grey fabric
  currentMeters: integer("current_meters"), // running balance, updated with each journey entry
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const handoffLogs = pgTable("handoff_logs", {
  id: text("id").primaryKey(),
  batchId: text("batch_id").notNull().references(() => batches.id),
  fromDepartmentId: text("from_department_id").references(() => departments.id),
  toDepartmentId: text("to_department_id").notNull().references(() => departments.id),
  piecesReceived: integer("pieces_received").notNull(),
  piecesRework: integer("pieces_rework").notNull().default(0),
  notes: text("notes"),
  loggedByUserId: text("logged_by_user_id").notNull().references(() => user.id),
  occurredAt: timestamp("occurred_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workerReports = pgTable("worker_reports", {
  id: text("id").primaryKey(),
  workerId: text("worker_id").notNull().references(() => user.id),
  fabricTypeId: text("fabric_type_id").notNull().references(() => fabricTypes.id),
  taskTypeId: text("task_type_id").notNull().references(() => taskTypes.id),
  piecesCount: integer("pieces_count").notNull(),
  reportDate: text("report_date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const employees = pgTable("employees", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  position: text("position"),
  departmentId: text("department_id").references(() => departments.id),
  employmentType: text("employment_type").notNull().default("permanent"),
  payType: text("pay_type").notNull().default("monthly"),
  payRate: real("pay_rate"),
  dateJoined: text("date_joined"),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  userId: text("user_id").references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").notNull().references(() => employees.id),
  date: text("date").notNull(),
  status: text("status").notNull().default("present"),
  source: text("source").notNull().default("manual"),
  notes: text("notes"),
  markedByUserId: text("marked_by_user_id").references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  description: text("description").notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  urgency: text("urgency").notNull().default("medium"),
  assignedTo: text("assigned_to"),
  assignedDeptId: text("assigned_dept_id").references(() => departments.id),
  status: text("status").notNull().default("open"),
  createdByUserId: text("created_by_user_id").notNull().references(() => user.id),
  dueDate: text("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ── Relations ─────────────────────────────────────────────────────────────────

export const batchesRelations = relations(batches, ({ one, many }) => ({
  fabricType: one(fabricTypes, { fields: [batches.fabricTypeId], references: [fabricTypes.id] }),
  batchIdType: one(batchIdTypes, { fields: [batches.batchIdTypeId], references: [batchIdTypes.id] }),
  currentDepartment: one(departments, { fields: [batches.currentDepartmentId], references: [departments.id] }),
  handoffLogs: many(handoffLogs),
  journeyLogs: many(batchJourneyLogs),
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

export const employeesRelations = relations(employees, ({ one, many }) => ({
  department: one(departments, { fields: [employees.departmentId], references: [departments.id] }),
  user: one(user, { fields: [employees.userId], references: [user.id] }),
  attendance: many(attendance),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, { fields: [attendance.employeeId], references: [employees.id] }),
  markedBy: one(user, { fields: [attendance.markedByUserId], references: [user.id] }),
}));

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  user: one(user, { fields: [activityLog.userId], references: [user.id] }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  createdBy: one(user, { fields: [tasks.createdByUserId], references: [user.id] }),
  assignedDept: one(departments, { fields: [tasks.assignedDeptId], references: [departments.id] }),
}));

// ── Batch journey logs (pre-production external tracking) ─────────────────────

export const batchJourneyLogs = pgTable("batch_journey_logs", {
  id: text("id").primaryKey(),
  batchId: text("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  event: text("event").notNull(), // free text: "Sent for dyeing", "Came back from dyeing"
  vendor: text("vendor"), // free text vendor name
  metersIn: integer("meters_in"), // meters received back (optional)
  metersOut: integer("meters_out"), // meters sent out (optional)
  type: text("type").notNull().default("note"), // sent_out | received_back | note
  loggedByUserId: text("logged_by_user_id").references(() => user.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const batchJourneyLogsRelations = relations(batchJourneyLogs, ({ one }) => ({
  batch: one(batches, { fields: [batchJourneyLogs.batchId], references: [batches.id] }),
  loggedBy: one(user, { fields: [batchJourneyLogs.loggedByUserId], references: [user.id] }),
}));
