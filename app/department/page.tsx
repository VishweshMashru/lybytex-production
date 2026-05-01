"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Select, Btn, Toast, ErrorBanner, Badge } from "@/components/ui";

export default function DepartmentPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [batches, setBatches] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    batchId: "", fromDepartmentId: "", toDepartmentId: "",
    piecesReceived: "", piecesRework: "0", notes: "",
    occurredAt: new Date().toISOString().slice(0, 16),
    isManualTime: false,
  });

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    setLoading(true);
    const [bRes, dRes] = await Promise.all([fetch("/api/batches?status=active"), fetch("/api/departments")]);
    setBatches(await bRes.json());
    setDepartments(await dRes.json());
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/handoffs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: form.batchId,
          fromDepartmentId: form.fromDepartmentId || null,
          toDepartmentId: form.toDepartmentId,
          piecesReceived: parseInt(form.piecesReceived),
          piecesRework: parseInt(form.piecesRework) || 0,
          notes: form.notes,
          occurredAt: form.occurredAt,
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setForm(p => ({ ...p, batchId: "", piecesReceived: "", piecesRework: "0", notes: "" }));
        setTimeout(() => setSuccess(false), 3000);
        fetchData();
      } else {
        const d = await res.json();
        setError(d.error || "Failed to submit");
      }
    } finally { setSubmitting(false); }
  }

  const selectedBatch = batches.find(b => b.id === form.batchId);

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>
      Loading...
    </div>
  );

  return (
    <Shell userName={session?.user?.name} role="department" title="Handoff">
      <div style={{ padding: "20px 16px", maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message="Handoff logged successfully" />}
        {error && <ErrorBanner message={error} />}

        {/* Active batches quick view */}
        {batches.length > 0 && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 10 }}>
              Active Batches ({batches.length})
            </div>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {batches.map(b => (
                <button
                  key={b.id}
                  onClick={() => setForm(p => ({ ...p, batchId: b.id }))}
                  style={{
                    flexShrink: 0,
                    background: form.batchId === b.id ? "rgba(249,115,22,0.15)" : "var(--surface)",
                    border: form.batchId === b.id ? "1px solid var(--accent)" : "1px solid var(--border)",
                    borderRadius: 12, padding: "10px 14px", textAlign: "left", cursor: "pointer",
                    minWidth: 130,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: form.batchId === b.id ? "var(--accent)" : "var(--text)" }}>{b.batchRef}</div>
                  <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{b.fabricType?.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{b.currentDepartment?.name || "Incoming"}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {batches.length === 0 && (
          <Card>
            <div style={{ textAlign: "center", color: "var(--text2)", fontSize: 14, padding: "12px 0" }}>No active batches</div>
          </Card>
        )}

        {/* Form */}
        <Card>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: "var(--text)" }}>Log Handoff</div>
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            <Field label="Batch">
              <Select value={form.batchId} onChange={e => setForm(p => ({ ...p, batchId: e.target.value }))} required>
                <option value="">Select batch...</option>
                {batches.map(b => (
                  <option key={b.id} value={b.id}>{b.batchRef} — {b.fabricType?.name} ({b.totalPieces} pcs)</option>
                ))}
              </Select>
              {selectedBatch && (
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>
                  Currently at: <span style={{ color: "var(--accent)", fontWeight: 600 }}>{selectedBatch.currentDepartment?.name || "Incoming"}</span>
                </div>
              )}
            </Field>

            <Field label="From Department">
              <Select value={form.fromDepartmentId} onChange={e => setForm(p => ({ ...p, fromDepartmentId: e.target.value }))}>
                <option value="">— Incoming (new batch) —</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>

            <Field label="Your Department *">
              <Select value={form.toDepartmentId} onChange={e => setForm(p => ({ ...p, toDepartmentId: e.target.value }))} required>
                <option value="">Select your dept...</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Pieces Received *">
                <input
                  type="number" min="1" required
                  value={form.piecesReceived}
                  onChange={e => setForm(p => ({ ...p, piecesReceived: e.target.value }))}
                  style={{ borderRadius: 10, padding: "12px 14px" }}
                />
              </Field>
              <Field label="For Rework">
                <input
                  type="number" min="0"
                  value={form.piecesRework}
                  onChange={e => setForm(p => ({ ...p, piecesRework: e.target.value }))}
                  style={{ borderRadius: 10, padding: "12px 14px" }}
                />
              </Field>
            </div>

            <Field label="Time">
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, cursor: "pointer" }}>
                <input
                  type="checkbox" checked={form.isManualTime}
                  onChange={e => setForm(p => ({ ...p, isManualTime: e.target.checked }))}
                  style={{ width: "auto", accentColor: "var(--accent)" }}
                />
                <span style={{ fontSize: 13, color: "var(--text2)" }}>Set manually (end of shift)</span>
              </label>
              {form.isManualTime ? (
                <input
                  type="datetime-local" value={form.occurredAt}
                  onChange={e => setForm(p => ({ ...p, occurredAt: e.target.value }))}
                  style={{ borderRadius: 10, padding: "12px 14px" }}
                />
              ) : (
                <div style={{
                  background: "var(--surface2)", border: "1px solid var(--border2)",
                  borderRadius: 10, padding: "12px 14px", fontSize: 14, color: "var(--text2)",
                }}>
                  Now — {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </div>
              )}
            </Field>

            <Field label="Notes (optional)">
              <textarea
                value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                rows={2}
                placeholder="Any issues or remarks..."
                style={{ borderRadius: 10, padding: "12px 14px", resize: "none" }}
              />
            </Field>

            <Btn type="submit" disabled={submitting} style={{ marginTop: 4 }}>
              {submitting ? "Logging..." : "Log Handoff"}
            </Btn>
          </form>
        </Card>
      </div>
    </Shell>
  );
}
