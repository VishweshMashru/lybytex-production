"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Btn, Toast, ErrorBanner, Badge, SectionTitle } from "@/components/ui";

export default function WorkersPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchWorkers();
  }, [session, isPending]);

  async function fetchWorkers() {
    setLoading(true);
    const res = await fetch("/api/workers");
    const data = await res.json();
    setWorkers(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function createWorker(e: React.FormEvent) {
    e.preventDefault(); setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/workers", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess("Worker account created");
        setShowForm(false);
        setForm({ name: "", email: "", password: "" });
        fetchWorkers();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed");
      }
    } finally { setSubmitting(false); }
  }

  async function toggleStatus(worker: any) {
    const isActive = worker.role === "stone_worker";
    await fetch("/api/workers", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: worker.id, status: isActive ? "inactive" : "active" }),
    });
    fetchWorkers();
  }

  const active = workers.filter(w => w.role === "stone_worker");
  const inactive = workers.filter(w => w.role === "stone_worker_inactive");

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>
  );

  return (
    <Shell role="supervisor" title="Workers">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--green)" }}>{active.length}</div>
            <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>Active Workers</div>
          </div>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text2)" }}>{inactive.length}</div>
            <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>Inactive</div>
          </div>
        </div>

        <Btn onClick={() => setShowForm(!showForm)} variant={showForm ? "ghost" : "primary"}>
          {showForm ? "Cancel" : "+ Add Worker Account"}
        </Btn>

        {showForm && (
          <Card>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>New Stone Worker Account</div>
            <form onSubmit={createWorker} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Full Name *">
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Heena Shaikh" required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Field label="Email *">
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="worker@example.com" required style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <Field label="Password *">
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Min 8 characters" required minLength={8} style={{ borderRadius: 10, padding: "12px 14px" }} />
              </Field>
              <div style={{ fontSize: 12, color: "var(--text3)", background: "var(--surface2)", borderRadius: 10, padding: "10px 12px" }}>
                The worker will use this email and password to log in and submit daily reports.
              </div>
              <Btn type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Account"}</Btn>
            </form>
          </Card>
        )}

        {/* Active workers */}
        {active.length > 0 && (
          <div>
            <SectionTitle>Active ({active.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {active.map((w, i) => (
                <div key={w.id} style={{
                  padding: "13px 16px",
                  borderBottom: i < active.length - 1 ? "1px solid var(--border)" : "none",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{w.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{w.email}</div>
                  </div>
                  <button onClick={() => toggleStatus(w)} style={{
                    background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
                    color: "var(--red)", fontSize: 11, fontWeight: 700,
                    padding: "5px 12px", borderRadius: 8, cursor: "pointer", minHeight: "auto",
                  }}>Deactivate</button>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* Inactive workers */}
        {inactive.length > 0 && (
          <div>
            <SectionTitle>Inactive ({inactive.length})</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {inactive.map((w, i) => (
                <div key={w.id} style={{
                  padding: "13px 16px",
                  borderBottom: i < inactive.length - 1 ? "1px solid var(--border)" : "none",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  opacity: 0.6,
                }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{w.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{w.email}</div>
                  </div>
                  <button onClick={() => toggleStatus(w)} style={{
                    background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)",
                    color: "var(--green)", fontSize: 11, fontWeight: 700,
                    padding: "5px 12px", borderRadius: 8, cursor: "pointer", minHeight: "auto",
                  }}>Activate</button>
                </div>
              ))}
            </Card>
          </div>
        )}

        {workers.length === 0 && !showForm && (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>
            No worker accounts yet — add the first one above
          </div>
        )}
      </div>
    </Shell>
  );
}
