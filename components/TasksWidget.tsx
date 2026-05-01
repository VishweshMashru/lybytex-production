"use client";
import { useState, useEffect } from "react";

const URGENCY_CONFIG = {
  urgent: { label: "URGENT", color: "var(--red)",    bg: "rgba(239,68,68,0.15)"  },
  medium: { label: "MEDIUM", color: "var(--accent)", bg: "rgba(249,115,22,0.15)" },
  low:    { label: "LOW",    color: "var(--text2)",  bg: "var(--surface2)"       },
};

export default function TasksWidget({ compact = false }: { compact?: boolean }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTasks(); }, []);

  async function fetchTasks() {
    const res = await fetch("/api/tasks?status=open");
    const data = await res.json();
    setTasks(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function markDone(id: string) {
    await fetch("/api/tasks", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "done" }),
    });
    fetchTasks();
  }

  const sorted = [...tasks].sort((a, b) => {
    const order = { urgent: 0, medium: 1, low: 2 };
    return (order[a.urgency as keyof typeof order] ?? 1) - (order[b.urgency as keyof typeof order] ?? 1);
  });

  if (loading) return null;
  if (tasks.length === 0) return (
    <div style={{ textAlign: "center", color: "var(--text3)", fontSize: 13, padding: "12px 0" }}>No open tasks</div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {sorted.map(task => {
        const cfg = URGENCY_CONFIG[task.urgency as keyof typeof URGENCY_CONFIG] || URGENCY_CONFIG.medium;
        const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();
        return (
          <div key={task.id} style={{
            background: "var(--surface2)",
            border: `1px solid ${task.urgency === "urgent" ? "rgba(239,68,68,0.3)" : "var(--border)"}`,
            borderRadius: 12, padding: "12px 14px",
            borderLeft: `3px solid ${cfg.color}`,
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{task.title}</span>
                  <span style={{ fontSize: 9, fontWeight: 800, color: cfg.color, background: cfg.bg, borderRadius: 4, padding: "1px 6px" }}>
                    {cfg.label}
                  </span>
                  {isOverdue && (
                    <span style={{ fontSize: 9, fontWeight: 800, color: "var(--red)", background: "rgba(239,68,68,0.1)", borderRadius: 4, padding: "1px 6px" }}>
                      OVERDUE
                    </span>
                  )}
                </div>
                {task.description && !compact && (
                  <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 6, lineHeight: 1.4 }}>{task.description}</div>
                )}
                {task.dueDate && (
                  <div style={{ fontSize: 11, color: isOverdue ? "var(--red)" : "var(--text3)" }}>
                    Due {new Date(task.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </div>
                )}
              </div>
              <button onClick={() => markDone(task.id)} style={{
                background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
                color: "var(--green)", borderRadius: 8, padding: "6px 12px",
                fontWeight: 700, fontSize: 12, cursor: "pointer", minHeight: "auto", flexShrink: 0,
              }}>Done</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
