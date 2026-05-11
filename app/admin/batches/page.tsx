"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/Shell";
import { Card, Field, Btn, Toast, ErrorBanner, Badge, SectionTitle } from "@/components/ui";

const PHASE_BADGE: Record<string, { label: string; color: "orange" | "blue" | "green" | "gray" }> = {
  pre_production: { label: "Pre-Prod",    color: "blue"   },
  in_production:  { label: "On Floor",    color: "orange" },
  completed:      { label: "Done",        color: "green"  },
};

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
  const [filter, setFilter] = useState("active");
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

  async function deleteBatch(id: string) {
    if (!confirm("Delete this batch and all its journey logs?")) return;
    await fetch("/api/batches", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchData();
  }

  if (isPending || loading) return <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;

  const filtered = batches.filter(b => {
    if (filter === "active") return b.status === "active";
    if (filter === "completed") return b.status === "completed";
    return true;
  });

  const preProd  = filtered.filter(b => (b.phase || "pre_production") === "pre_production");
  const onFloor  = filtered.filter(b => b.phase === "in_production");
  const done     = filtered.filter(b => b.status === "completed");

  return (
    <Shell role="admin" title="Batches">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { label: "Pre-Production", value: batches.filter(b => (b.phase || "pre_production") === "pre_production" && b.status === "active").length, color: "var(--blue)" },
            { label: "On Floor",       value: batches.filter(b => b.phase === "in_production").length,  color: "var(--accent)" },
            { label: "Completed",      value: batches.filter(b => b.status === "completed").length,     color: "var(--green)"  },
          ].map(s => (
            <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 10, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
            </div>
          ))}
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

        {/* Filter */}
        <div style={{ display: "flex", gap: 8 }}>
          {["active", "completed", "all"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              background: filter === f ? "var(--accent)" : "var(--surface)",
              border: filter === f ? "none" : "1px solid var(--border)",
              color: filter === f ? "#fff" : "var(--text2)",
              borderRadius: 20, padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
          ))}
        </div>

        {/* Pre-production batches */}
        {preProd.length > 0 && (
          <div>
            <SectionTitle>Pre-Production — External Processing ({preProd.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {preProd.map((b, i) => (
                <Link key={b.id} href={`/admin/batches/${b.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div style={{
                    padding: "14px 16px",
                    borderBottom: i < preProd.length - 1 ? "1px solid var(--border)" : "none",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalMeters}m</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{new Date(b.createdAt).toLocaleDateString("en-IN")}</div>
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

        {/* On factory floor */}
        {onFloor.length > 0 && (
          <div>
            <SectionTitle>On Factory Floor ({onFloor.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {onFloor.map((b, i) => (
                <Link key={b.id} href={`/admin/batches/${b.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div style={{
                    padding: "14px 16px",
                    borderBottom: i < onFloor.length - 1 ? "1px solid var(--border)" : "none",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalMeters}m</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{b.currentDepartment?.name || "Laser Cutting"}</div>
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

        {/* Completed */}
        {done.length > 0 && filter !== "active" && (
          <div>
            <SectionTitle>Completed ({done.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {done.map((b, i) => (
                <Link key={b.id} href={`/admin/batches/${b.id}`} style={{ textDecoration: "none", display: "block" }}>
                  <div style={{
                    padding: "14px 16px",
                    borderBottom: i < done.length - 1 ? "1px solid var(--border)" : "none",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalMeters}m</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Badge label="Done" color="green" />
                      <span style={{ color: "var(--text3)", fontSize: 16 }}>›</span>
                    </div>
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        )}

        {filtered.length === 0 && !showForm && (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No batches yet</div>
        )}
      </div>
    </Shell>
  );
}
