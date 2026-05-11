"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/Shell";
import { Card, Badge, SectionTitle, Field, Btn, Toast, ErrorBanner } from "@/components/ui";

export default function SupervisorBatchesPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [batches, setBatches] = useState<any[]>([]);
  const [fabricTypes, setFabricTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ batchRef: "", fabricTypeId: "", totalMeters: "", arrivalDate: "", supplierName: "", notes: "" });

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
        body: JSON.stringify({ ...form, totalMeters: parseInt(form.totalMeters), batchIdTypeId: btypes[0]?.id }),
      });
      if (res.ok) {
        setSuccess("Batch created"); setShowForm(false);
        setForm({ batchRef: "", fabricTypeId: "", totalMeters: "", arrivalDate: "", supplierName: "", notes: "" });
        fetchData(); setTimeout(() => setSuccess(""), 3000);
      } else { const d = await res.json(); setError(d.error || "Failed"); }
    } finally { setSubmitting(false); }
  }

  if (isPending || loading) return <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;

  const preProd = batches.filter(b => (b.phase || "pre_production") === "pre_production" && b.status === "active");
  const onFloor = batches.filter(b => b.phase === "in_production");

  return (
    <Shell role="supervisor" title="Batches">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--blue)" }}>{preProd.length}</div>
            <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>Pre-Production</div>
          </div>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>{onFloor.length}</div>
            <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>On Factory Floor</div>
          </div>
        </div>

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
              <Field label="Total Meters *">
                <input type="number" value={form.totalMeters} onChange={e => setForm(p => ({ ...p, totalMeters: e.target.value }))}
                  required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Arrival Date">
                  <input type="date" value={form.arrivalDate} onChange={e => setForm(p => ({ ...p, arrivalDate: e.target.value }))}
                    style={{ borderRadius: 10, padding: "12px 14px" }} />
                </Field>
                <Field label="Supplier Name">
                  <input value={form.supplierName} onChange={e => setForm(p => ({ ...p, supplierName: e.target.value }))}
                    placeholder="e.g. Ravi Textiles" style={{ borderRadius: 10, padding: "12px 14px" }} />
                </Field>
              </div>
              <Field label="Notes">
                <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Optional..." style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Btn type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Batch"}</Btn>
            </form>
          </Card>
        )}

        {preProd.length > 0 && (
          <div>
            <SectionTitle>Pre-Production ({preProd.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {preProd.map((b, i) => (
                <Link key={b.id} href={`/supervisor/batches/${b.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div style={{ padding: "14px 16px", borderBottom: i < preProd.length - 1 ? "1px solid var(--border)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.currentMeters || b.totalMeters}m</div>
                      {b.supplierName && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{b.supplierName}</div>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Badge label="Pre-Prod" color="blue" />
                      <span style={{ color: "var(--text3)", fontSize: 16 }}>›</span>
                    </div>
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        )}

        {onFloor.length > 0 && (
          <div>
            <SectionTitle>On Factory Floor ({onFloor.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {onFloor.map((b, i) => (
                <Link key={b.id} href={`/supervisor/batches/${b.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div style={{ padding: "14px 16px", borderBottom: i < onFloor.length - 1 ? "1px solid var(--border)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.currentMeters || b.totalMeters}m</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{b.currentDepartment?.name || "Laser Cutting"}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Badge label="On Floor" color="orange" />
                      <span style={{ color: "var(--text3)", fontSize: 16 }}>›</span>
                    </div>
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        )}

        {preProd.length === 0 && onFloor.length === 0 && !showForm && (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No active batches</div>
        )}
      </div>
    </Shell>
  );
}
