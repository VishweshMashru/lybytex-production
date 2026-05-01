"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Select, Btn, Toast, ErrorBanner, Badge, SectionTitle } from "@/components/ui";

export default function BatchesPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [batches, setBatches] = useState<any[]>([]);
  const [fabricTypes, setFabricTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ batchRef: "", fabricTypeId: "", totalPieces: "", notes: "" });

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    setLoading(true);
    const [bRes, fRes] = await Promise.all([fetch("/api/batches"), fetch("/api/fabric-types")]);
    setBatches(await bRes.json());
    setFabricTypes(await fRes.json());
    setLoading(false);
  }

  async function createBatch(e: React.FormEvent) {
    e.preventDefault(); setSubmitting(true); setError("");
    try {
      const btRes = await fetch("/api/batch-id-types");
      const btypes = await btRes.json();
      const res = await fetch("/api/batches", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, totalPieces: parseInt(form.totalPieces), batchIdTypeId: btypes[0]?.id }),
      });
      if (res.ok) {
        setSuccess("Batch created"); setShowForm(false);
        setForm({ batchRef: "", fabricTypeId: "", totalPieces: "", notes: "" });
        fetchData(); setTimeout(() => setSuccess(""), 3000);
      } else { const d = await res.json(); setError(d.error || "Failed"); }
    } finally { setSubmitting(false); }
  }

  async function markComplete(id: string) {
    await fetch(`/api/batches/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    setSuccess("Batch marked complete");
    setTimeout(() => setSuccess(""), 3000);
    fetchData();
  }

  if (isPending || loading) return <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;

  const active = batches.filter(b => b.status === "active");
  const done = batches.filter(b => b.status === "completed");

  return (
    <Shell role="admin" title="Batches">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        <Btn onClick={() => setShowForm(!showForm)} variant={showForm ? "ghost" : "primary"}>
          {showForm ? "Cancel" : "+ New Batch"}
        </Btn>

        {showForm && (
          <Card>
            <form onSubmit={createBatch} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Batch Reference *">
                <input value={form.batchRef} onChange={e => setForm(p => ({ ...p, batchRef: e.target.value }))}
                  placeholder="e.g. 2025-042" required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Field label="Fabric Type *">
                <select value={form.fabricTypeId} onChange={e => setForm(p => ({ ...p, fabricTypeId: e.target.value }))}
                  required style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                  <option value="">Select fabric...</option>
                  {fabricTypes.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </Field>
              <Field label="Total Pieces *">
                <input type="number" value={form.totalPieces} onChange={e => setForm(p => ({ ...p, totalPieces: e.target.value }))}
                  required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Field label="Notes">
                <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Optional..." style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Btn type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Batch"}</Btn>
            </form>
          </Card>
        )}

        {active.length > 0 && (
          <div>
            <SectionTitle>Active ({active.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {active.map((b, i) => (
                <div key={b.id} style={{ padding: "14px 16px", borderBottom: i < active.length - 1 ? "1px solid var(--border)" : "none" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalPieces} pcs</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{new Date(b.createdAt).toLocaleDateString("en-IN")}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
                      <Badge label={b.currentDepartment?.name || "Incoming"} color="orange" />
                      <button onClick={() => markComplete(b.id)} style={{
                        background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
                        color: "var(--green)", fontSize: 11, fontWeight: 700,
                        padding: "5px 10px", borderRadius: 8, cursor: "pointer", minHeight: "auto",
                      }}>Mark Complete ✓</button>
                    </div>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {done.length > 0 && (
          <div>
            <SectionTitle>Completed ({done.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {done.map((b, i) => (
                <div key={b.id} style={{ padding: "14px 16px", borderBottom: i < done.length - 1 ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{b.batchRef}</div>
                    <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalPieces} pcs</div>
                  </div>
                  <Badge label="Done" color="green" />
                </div>
              ))}
            </Card>
          </div>
        )}

        {batches.length === 0 && !showForm && (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No batches yet</div>
        )}
      </div>
    </Shell>
  );
}
