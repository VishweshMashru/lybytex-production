"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Select, Btn, Toast, ErrorBanner } from "@/components/ui";

interface Entry { fabricTypeId: string; taskTypeId: string; piecesCount: string; notes: string; }

export default function StoneWorkerPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [fabricTypes, setFabricTypes] = useState<any[]>([]);
  const [taskTypes, setTaskTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [entries, setEntries] = useState<Entry[]>([{ fabricTypeId: "", taskTypeId: "", piecesCount: "", notes: "" }]);

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    setLoading(true);
    const [fRes, tRes] = await Promise.all([fetch("/api/fabric-types"), fetch("/api/task-types")]);
    setFabricTypes(await fRes.json());
    setTaskTypes(await tRes.json());
    setLoading(false);
  }

  function addEntry() { setEntries(p => [...p, { fabricTypeId: "", taskTypeId: "", piecesCount: "", notes: "" }]); }
  function removeEntry(i: number) { setEntries(p => p.filter((_, idx) => idx !== i)); }
  function updateEntry(i: number, field: keyof Entry, value: string) {
    setEntries(p => p.map((e, idx) => idx === i ? { ...e, [field]: value } : e));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/worker-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: entries.map(en => ({ ...en, piecesCount: parseInt(en.piecesCount) })) }),
      });
      if (res.ok) {
        setSuccess(true);
        setEntries([{ fabricTypeId: "", taskTypeId: "", piecesCount: "", notes: "" }]);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const d = await res.json();
        setError(d.error || "Failed to submit");
      }
    } finally { setSubmitting(false); }
  }

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>
  );

  return (
    <Shell userName={session?.user?.name} role="stone_worker" title="Report">
      <div style={{ padding: "20px 16px", maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Header */}
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Daily Report</div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 4 }}>{today}</div>
        </div>

        {success && <Toast message="Report submitted!" />}
        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {entries.map((entry, i) => (
            <Card key={i}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Task {i + 1}
                </div>
                {entries.length > 1 && (
                  <button type="button" onClick={() => removeEntry(i)}
                    style={{ background: "none", border: "none", color: "var(--red)", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: "4px 0" }}>
                    Remove
                  </button>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <Field label="Fabric Type *">
                  <Select value={entry.fabricTypeId} onChange={e => updateEntry(i, "fabricTypeId", e.target.value)} required>
                    <option value="">Select fabric...</option>
                    {fabricTypes.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </Select>
                </Field>

                <Field label="Task *">
                  <Select value={entry.taskTypeId} onChange={e => updateEntry(i, "taskTypeId", e.target.value)} required>
                    <option value="">Select task...</option>
                    {taskTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </Select>
                </Field>

                <Field label="Pieces Done *">
                  <input
                    type="number" min="1" required
                    value={entry.piecesCount}
                    onChange={e => updateEntry(i, "piecesCount", e.target.value)}
                    placeholder="0"
                    style={{ borderRadius: 10, padding: "12px 14px" }}
                  />
                </Field>

                <Field label="Notes (optional)">
                  <input
                    type="text"
                    value={entry.notes}
                    onChange={e => updateEntry(i, "notes", e.target.value)}
                    placeholder="Any remarks..."
                    style={{ borderRadius: 10, padding: "12px 14px" }}
                  />
                </Field>
              </div>
            </Card>
          ))}

          {/* Add task button */}
          <button type="button" onClick={addEntry} style={{
            background: "none",
            border: "2px dashed var(--border2)",
            borderRadius: 14, padding: "16px",
            color: "var(--text2)", fontSize: 14, fontWeight: 600,
            cursor: "pointer", width: "100%",
            transition: "border-color 0.15s, color 0.15s",
          }}>
            + Add Another Task
          </button>

          <Btn type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Report"}
          </Btn>
        </form>
      </div>
    </Shell>
  );
}
