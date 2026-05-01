"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Btn, Toast, ErrorBanner, SectionTitle } from "@/components/ui";

const URGENCY_CONFIG = {
  urgent: { label: "Urgent", color: "var(--red)",    bg: "rgba(239,68,68,0.15)",    border: "rgba(239,68,68,0.3)"    },
  medium: { label: "Medium", color: "var(--accent)", bg: "rgba(249,115,22,0.15)",   border: "rgba(249,115,22,0.3)"   },
  low:    { label: "Low",    color: "var(--text2)",  bg: "var(--surface2)",          border: "var(--border2)"         },
};

export default function AdminTasksPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [doneTasks, setDoneTasks] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showDone, setShowDone] = useState(false);
  const emptyForm = { title: "", description: "", urgency: "medium", assignedTo: "all", assignedDeptId: "", dueDate: "" };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    setLoading(true);
    const [tRes, tdRes, dRes] = await Promise.all([
      fetch("/api/tasks?status=open"),
      fetch("/api/tasks?status=done"),
      fetch("/api/departments"),
    ]);
    setTasks(await tRes.json());
    setDoneTasks(await tdRes.json());
    setDepartments(await dRes.json());
    setLoading(false);
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault(); setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/tasks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          assignedDeptId: form.assignedTo === "department" ? form.assignedDeptId : null,
        }),
      });
      if (res.ok) {
        setSuccess("Task created"); setShowForm(false); setForm(emptyForm);
        fetchData(); setTimeout(() => setSuccess(""), 3000);
      } else { const d = await res.json(); setError(d.error || "Failed"); }
    } finally { setSubmitting(false); }
  }

  async function markDone(id: string) {
    await fetch("/api/tasks", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: "done" }) });
    fetchData();
  }

  async function reopenTask(id: string) {
    await fetch("/api/tasks", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: "open" }) });
    fetchData();
  }

  async function deleteTask(id: string) {
    await fetch("/api/tasks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    fetchData();
  }

  function isOverdue(dueDate: string) {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  }

  if (isPending || loading) return <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;

  return (
    <Shell role="admin" title="Tasks">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { label: "Open", value: tasks.length, color: "var(--accent)" },
            { label: "Urgent", value: tasks.filter(t => t.urgency === "urgent").length, color: "var(--red)" },
            { label: "Done", value: doneTasks.length, color: "var(--green)" },
          ].map(s => (
            <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <Btn onClick={() => setShowForm(!showForm)} variant={showForm ? "ghost" : "primary"}>
          {showForm ? "Cancel" : "+ New Task"}
        </Btn>

        {showForm && (
          <Card>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>New Task</div>
            <form onSubmit={createTask} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Title *">
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="What needs to be done?" required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>

              <Field label="Description">
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={2} placeholder="More details..." style={{ borderRadius: 10, padding: "12px 14px", resize: "none" }} />
              </Field>

              {/* Urgency */}
              <Field label="Urgency">
                <div style={{ display: "flex", gap: 8 }}>
                  {(["low", "medium", "urgent"] as const).map(u => {
                    const cfg = URGENCY_CONFIG[u];
                    const active = form.urgency === u;
                    return (
                      <button key={u} type="button" onClick={() => setForm(p => ({ ...p, urgency: u }))} style={{
                        flex: 1, padding: "10px 0", borderRadius: 10, cursor: "pointer", minHeight: "auto",
                        background: active ? cfg.bg : "var(--surface2)",
                        border: active ? `1px solid ${cfg.border}` : "1px solid var(--border2)",
                        color: active ? cfg.color : "var(--text3)",
                        fontWeight: 700, fontSize: 13,
                      }}>{cfg.label}</button>
                    );
                  })}
                </div>
              </Field>

              {/* Assign to */}
              <Field label="Assign To">
                <select value={form.assignedTo} onChange={e => setForm(p => ({ ...p, assignedTo: e.target.value }))}
                  style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                  <option value="all">Everyone</option>
                  <option value="supervisor">Supervisors</option>
                  <option value="department">Specific Department</option>
                </select>
              </Field>

              {form.assignedTo === "department" && (
                <Field label="Department">
                  <select value={form.assignedDeptId} onChange={e => setForm(p => ({ ...p, assignedDeptId: e.target.value }))}
                    style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }} required>
                    <option value="">Select department...</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </Field>
              )}

              <Field label="Due Date (optional)">
                <input type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
                  style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>

              <Btn type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Task"}</Btn>
            </form>
          </Card>
        )}

        {/* Open tasks — sorted by urgency */}
        {tasks.length === 0 && !showForm ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No open tasks</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[...tasks]
              .sort((a, b) => {
                const order = { urgent: 0, medium: 1, low: 2 };
                return (order[a.urgency as keyof typeof order] ?? 1) - (order[b.urgency as keyof typeof order] ?? 1);
              })
              .map(task => {
                const cfg = URGENCY_CONFIG[task.urgency as keyof typeof URGENCY_CONFIG] || URGENCY_CONFIG.medium;
                const overdue = isOverdue(task.dueDate);
                return (
                  <div key={task.id} style={{
                    background: "var(--surface)", border: `1px solid ${task.urgency === "urgent" ? "rgba(239,68,68,0.3)" : "var(--border)"}`,
                    borderRadius: 16, padding: "16px",
                    borderLeft: `3px solid ${cfg.color}`,
                  }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{task.title}</span>
                          <span style={{ fontSize: 10, fontWeight: 800, color: cfg.color, background: cfg.bg, borderRadius: 6, padding: "2px 8px", letterSpacing: "0.5px" }}>
                            {cfg.label.toUpperCase()}
                          </span>
                          {overdue && (
                            <span style={{ fontSize: 10, fontWeight: 800, color: "var(--red)", background: "rgba(239,68,68,0.1)", borderRadius: 6, padding: "2px 8px" }}>
                              OVERDUE
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 8, lineHeight: 1.5 }}>{task.description}</div>
                        )}
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, color: "var(--text3)" }}>
                            → {task.assignedTo === "all" ? "Everyone" : task.assignedTo === "supervisor" ? "Supervisors" : task.assignedDept?.name}
                          </span>
                          {task.dueDate && (
                            <span style={{ fontSize: 11, color: overdue ? "var(--red)" : "var(--text3)" }}>
                              Due {new Date(task.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </span>
                          )}
                          <span style={{ fontSize: 11, color: "var(--text3)" }}>
                            by {task.createdBy?.name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button onClick={() => markDone(task.id)} style={{
                        flex: 1, background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
                        color: "var(--green)", borderRadius: 10, padding: "9px", fontWeight: 700, fontSize: 13, cursor: "pointer", minHeight: "auto",
                      }}>✓ Mark Done</button>
                      <button onClick={() => deleteTask(task.id)} style={{
                        background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
                        color: "var(--red)", borderRadius: 10, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer", minHeight: "auto",
                      }}>✕</button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* Done tasks collapsible */}
        {doneTasks.length > 0 && (
          <div>
            <button onClick={() => setShowDone(!showDone)} style={{
              width: "100%", background: "none", border: "1px solid var(--border)",
              color: "var(--text3)", borderRadius: 12, padding: "11px",
              fontWeight: 600, fontSize: 13, cursor: "pointer", minHeight: "auto",
            }}>
              {showDone ? "Hide" : "Show"} completed tasks ({doneTasks.length})
            </button>
            {showDone && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                {doneTasks.map(task => (
                  <div key={task.id} style={{
                    background: "var(--surface)", border: "1px solid var(--border)",
                    borderRadius: 14, padding: "14px 16px", opacity: 0.6,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", textDecoration: "line-through" }}>{task.title}</div>
                        {task.completedAt && (
                          <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 3 }}>
                            Done {new Date(task.completedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </div>
                        )}
                      </div>
                      <button onClick={() => reopenTask(task.id)} style={{
                        background: "none", border: "1px solid var(--border2)", color: "var(--text3)",
                        borderRadius: 8, padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", minHeight: "auto",
                      }}>Reopen</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
