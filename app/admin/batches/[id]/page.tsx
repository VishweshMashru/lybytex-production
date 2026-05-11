"use client";
import { useState, useEffect, use } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Toast, ErrorBanner, Btn, Field, SectionTitle } from "@/components/ui";

const TYPE_CONFIG = {
  sent_out:      { label: "Sent Out",      color: "var(--blue)",   icon: "↑", bg: "rgba(96,165,250,0.15)"  },
  received_back: { label: "Received Back", color: "var(--green)",  icon: "↓", bg: "rgba(34,197,94,0.15)"   },
  note:          { label: "Note",          color: "var(--text2)",  icon: "·", bg: "var(--surface2)"         },
};

const PHASE_CONFIG = {
  pre_production: { label: "Pre-Production",   color: "var(--blue)",   bg: "rgba(96,165,250,0.12)"  },
  in_production:  { label: "On Factory Floor", color: "var(--accent)", bg: "rgba(249,115,22,0.12)"  },
  completed:      { label: "Packed & Ready",   color: "var(--green)",  bg: "rgba(34,197,94,0.12)"   },
};

const LIFECYCLE_STEPS = ["Pre-Production", "On Floor", "Laser Cutting", "Embroidery", "Stone Fixing", "QC", "Cutting", "Packing", "Completed"];

export default function BatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [batch, setBatch] = useState<any>(null);
  const [journeyLogs, setJourneyLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [moving, setMoving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [confirmMove, setConfirmMove] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const emptyForm = {
    date: new Date().toISOString().split("T")[0],
    event: "", vendor: "", type: "note", metersOut: "", metersIn: "",
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending, id]);

  async function fetchData() {
    setLoading(true);
    const [bRes, jRes] = await Promise.all([
      fetch(`/api/batches?status=all`),
      fetch(`/api/journey?batchId=${id}`),
    ]);
    const allBatches = await bRes.json();
    const found = Array.isArray(allBatches) ? allBatches.find((b: any) => b.id === id) : null;
    setBatch(found);
    setJourneyLogs(await jRes.json());
    setLoading(false);
  }

  async function addJourneyLog(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/journey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: id, date: form.date, event: form.event,
          vendor: form.vendor || null, type: form.type,
          metersOut: form.metersOut ? parseInt(form.metersOut) : null,
          metersIn: form.metersIn ? parseInt(form.metersIn) : null,
        }),
      });
      if (res.ok) {
        setSuccess("Entry added"); setShowForm(false); setForm(emptyForm);
        fetchData(); setTimeout(() => setSuccess(""), 3000);
      } else { const d = await res.json(); setError(d.error || "Failed"); }
    } finally { setSubmitting(false); }
  }

  async function deleteLog(logId: string) {
    await fetch("/api/journey", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: logId }),
    });
    fetchData();
  }

  async function moveToProduction() {
    setMoving(true);
    await fetch(`/api/batches/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phase: "in_production" }),
    });
    setMoving(false); setConfirmMove(false);
    setSuccess("Batch moved to factory floor!");
    setTimeout(() => setSuccess(""), 3000);
    fetchData();
  }

  async function deleteBatch() {
    setDeleting(true);
    await fetch("/api/batches", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setDeleting(false);
    setConfirmDelete(false);
    router.push("/admin/batches");
  }

  async function markComplete() {
    await fetch(`/api/batches/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed", phase: "completed" }),
    });
    setSuccess("Batch marked as Packed & Ready");
    setTimeout(() => setSuccess(""), 3000);
    fetchData();
  }

  const userRole = (session?.user as any)?.role;

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>
  );

  if (!batch) return (
    <Shell role={userRole} title="Batch">
      <div style={{ padding: 20, textAlign: "center", color: "var(--text3)" }}>Batch not found</div>
    </Shell>
  );

  const phase = batch.phase || "pre_production";
  const phaseCfg = PHASE_CONFIG[phase as keyof typeof PHASE_CONFIG] || PHASE_CONFIG.pre_production;
  const isPreProd = phase === "pre_production";
  const canEdit = ["admin", "supervisor"].includes(userRole);

  // Meters calculations
  const totalMeters = batch.totalMeters || 0;
  const currentMeters = batch.currentMeters || totalMeters;
  const totalLoss = totalMeters - currentMeters;
  const lossPercent = totalMeters > 0 ? ((totalLoss / totalMeters) * 100).toFixed(1) : "0";

  return (
    <Shell role={userRole} title={batch.batchRef}>
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        {/* Batch header card */}
        <Card>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)" }}>{batch.batchRef}</div>
              <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 3 }}>{batch.fabricType?.name}</div>
              {batch.supplierName && (
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>from {batch.supplierName}</div>
              )}
              {batch.arrivalDate && (
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>
                  Arrived {new Date(batch.arrivalDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              )}
            </div>
            <span style={{
              background: phaseCfg.bg, color: phaseCfg.color,
              borderRadius: 10, padding: "5px 12px",
              fontSize: 11, fontWeight: 700, letterSpacing: "0.3px", flexShrink: 0,
            }}>{phaseCfg.label}</span>
          </div>

          {/* Meters balance */}
          <div style={{
            background: "var(--surface2)", borderRadius: 12, padding: "14px 16px",
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8,
          }}>
            <div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>Started</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)" }}>{totalMeters}m</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>Current</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "var(--accent)" }}>{currentMeters}m</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>Lost</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: totalLoss > 0 ? "var(--red)" : "var(--text3)" }}>
                {totalLoss > 0 ? `-${totalLoss}m` : "0m"}
              </div>
              {totalLoss > 0 && (
                <div style={{ fontSize: 10, color: "var(--red)", fontWeight: 600 }}>{lossPercent}%</div>
              )}
            </div>
          </div>

          {/* Progress bar */}
          {totalMeters > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 3,
                  width: `${(currentMeters / totalMeters) * 100}%`,
                  background: totalLoss > totalMeters * 0.1 ? "var(--red)" : "var(--green)",
                  transition: "width 0.3s",
                }} />
              </div>
              <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 4 }}>
                {((currentMeters / totalMeters) * 100).toFixed(1)}% remaining
              </div>
            </div>
          )}

          {batch.notes && (
            <div style={{ marginTop: 12, fontSize: 13, color: "var(--text2)", fontStyle: "italic" }}>{batch.notes}</div>
          )}

          {/* Action buttons */}
          {canEdit && (
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              {isPreProd && (
                <button onClick={() => setConfirmMove(true)} style={{
                  flex: 1, background: "var(--accent)", border: "none",
                  color: "#fff", borderRadius: 10, padding: "11px",
                  fontWeight: 700, fontSize: 13, cursor: "pointer", minHeight: "auto",
                }}>Move to Factory Floor →</button>
              )}
              {phase === "in_production" && (
                <button onClick={markComplete} style={{
                  flex: 1, background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
                  color: "var(--green)", borderRadius: 10, padding: "11px",
                  fontWeight: 700, fontSize: 13, cursor: "pointer", minHeight: "auto",
                }}>Mark Packed & Ready ✓</button>
              )}
              {userRole === "admin" && (
                <button onClick={() => setConfirmDelete(true)} style={{
                  background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
                  color: "var(--red)", borderRadius: 10, padding: "11px 14px",
                  fontWeight: 700, fontSize: 13, cursor: "pointer", minHeight: "auto",
                }}>🗑</button>
              )}
            </div>
          )}
        </Card>

        {/* Lifecycle progress */}
        <Card>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 12 }}>Lifecycle</div>
          <div style={{ display: "flex", alignItems: "center", gap: 0, overflowX: "auto", paddingBottom: 4 }}>
            {["Grey Arrived", "Dyeing/Weaving", "On Floor", batch.currentDepartment?.name || "Processing", "Packed & Ready"].map((step, i, arr) => {
              const stepPhaseMap: Record<number, string[]> = {
                0: ["pre_production"],
                1: ["pre_production"],
                2: ["in_production"],
                3: ["in_production"],
                4: ["completed"],
              };
              const active = stepPhaseMap[i]?.includes(phase);
              const done = (phase === "in_production" && i < 2) || (phase === "completed" && i < 4);
              return (
                <div key={step} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                      background: done ? "var(--green)" : active ? "var(--accent)" : "var(--surface2)",
                      border: `2px solid ${done ? "var(--green)" : active ? "var(--accent)" : "var(--border2)"}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 11, color: done || active ? "#fff" : "var(--text3)", fontWeight: 800,
                    }}>
                      {done ? "✓" : i + 1}
                    </div>
                    <span style={{ fontSize: 9, color: active ? "var(--accent)" : done ? "var(--green)" : "var(--text3)", fontWeight: 600, textAlign: "center", maxWidth: 60 }}>{step}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <div style={{ width: 20, height: 2, background: done ? "var(--green)" : "var(--border)", flexShrink: 0, marginBottom: 20 }} />
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Journey timeline */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <SectionTitle>Journey Log</SectionTitle>
            {canEdit && (
              <button onClick={() => setShowForm(!showForm)} style={{
                background: showForm ? "var(--surface2)" : "var(--accent)",
                border: showForm ? "1px solid var(--border2)" : "none",
                color: showForm ? "var(--text2)" : "#fff",
                borderRadius: 8, padding: "5px 12px",
                fontSize: 12, fontWeight: 700, cursor: "pointer", minHeight: "auto",
              }}>{showForm ? "Cancel" : "+ Add Entry"}</button>
            )}
          </div>

          {showForm && (
            <Card style={{ marginBottom: 12 }}>
              <form onSubmit={addJourneyLog} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Date *">
                    <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                      required style={{ borderRadius: 10, padding: "10px 12px" }} />
                  </Field>
                  <Field label="Type">
                    <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                      style={{ borderRadius: 10, padding: "10px 12px", appearance: "none" }}>
                      <option value="sent_out">Sent Out</option>
                      <option value="received_back">Received Back</option>
                      <option value="note">Note</option>
                    </select>
                  </Field>
                </div>
                <Field label="What happened *">
                  <input value={form.event} onChange={e => setForm(p => ({ ...p, event: e.target.value }))}
                    placeholder="e.g. Sent for dyeing, Came back from Jacquard..."
                    required style={{ borderRadius: 10, padding: "10px 12px" }} />
                </Field>
                <Field label="Vendor / Party (optional)">
                  <input value={form.vendor} onChange={e => setForm(p => ({ ...p, vendor: e.target.value }))}
                    placeholder="e.g. Ravi Textiles" style={{ borderRadius: 10, padding: "10px 12px" }} />
                </Field>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Meters Sent Out">
                    <input type="number" value={form.metersOut} onChange={e => setForm(p => ({ ...p, metersOut: e.target.value }))}
                      placeholder="0" style={{ borderRadius: 10, padding: "10px 12px" }} />
                  </Field>
                  <Field label="Meters Received Back">
                    <input type="number" value={form.metersIn} onChange={e => setForm(p => ({ ...p, metersIn: e.target.value }))}
                      placeholder="0" style={{ borderRadius: 10, padding: "10px 12px" }} />
                  </Field>
                </div>
                {form.metersOut && form.metersIn && parseInt(form.metersOut) > parseInt(form.metersIn) && (
                  <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px 12px", fontSize: 13, color: "var(--red)", fontWeight: 600 }}>
                    ⚠ Loss: {parseInt(form.metersOut) - parseInt(form.metersIn)}m ({(((parseInt(form.metersOut) - parseInt(form.metersIn)) / parseInt(form.metersOut)) * 100).toFixed(1)}%)
                  </div>
                )}
                <Btn type="submit" disabled={submitting}>{submitting ? "Adding..." : "Add Entry"}</Btn>
              </form>
            </Card>
          )}

          {journeyLogs.length === 0 ? (
            <div style={{ textAlign: "center", color: "var(--text3)", padding: "24px 0", fontSize: 14 }}>
              No journey entries yet{canEdit ? " — add the first one above" : ""}
            </div>
          ) : (
            <div style={{ position: "relative" }}>
              <div style={{ position: "absolute", left: 15, top: 8, bottom: 8, width: 2, background: "var(--border)" }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {journeyLogs.map((log, i) => {
                  const cfg = TYPE_CONFIG[log.type as keyof typeof TYPE_CONFIG] || TYPE_CONFIG.note;
                  const entryLoss = log.type === "received_back" && log.metersOut && log.metersIn
                    ? log.metersOut - log.metersIn : 0;
                  return (
                    <div key={log.id} style={{ display: "flex", gap: 14, paddingBottom: i < journeyLogs.length - 1 ? 16 : 0 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                        background: cfg.bg, border: `2px solid ${cfg.color}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 14, color: cfg.color, fontWeight: 800, zIndex: 1, position: "relative",
                      }}>{cfg.icon}</div>
                      <div style={{
                        flex: 1, background: "var(--surface)", border: "1px solid var(--border)",
                        borderRadius: 12, padding: "12px 14px", marginTop: 2,
                      }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{log.event}</span>
                              <span style={{ fontSize: 10, fontWeight: 700, color: cfg.color, background: cfg.bg, borderRadius: 4, padding: "1px 6px" }}>
                                {cfg.label}
                              </span>
                            </div>
                            {log.vendor && (
                              <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 3, fontWeight: 600 }}>{log.vendor}</div>
                            )}
                            <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                              {log.metersOut && (
                                <span style={{ fontSize: 12, color: "var(--blue)", fontWeight: 600, background: "rgba(96,165,250,0.1)", borderRadius: 6, padding: "2px 8px" }}>
                                  ↑ {log.metersOut}m sent
                                </span>
                              )}
                              {log.metersIn && (
                                <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 600, background: "rgba(34,197,94,0.1)", borderRadius: 6, padding: "2px 8px" }}>
                                  ↓ {log.metersIn}m received
                                </span>
                              )}
                              {entryLoss > 0 && (
                                <span style={{ fontSize: 12, color: "var(--red)", fontWeight: 600, background: "rgba(239,68,68,0.1)", borderRadius: 6, padding: "2px 8px" }}>
                                  -{entryLoss}m loss ({((entryLoss / log.metersOut) * 100).toFixed(1)}%)
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 6 }}>
                              {new Date(log.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                              {log.loggedBy && ` · ${log.loggedBy.name}`}
                            </div>
                          </div>
                          {userRole === "admin" && (
                            <button onClick={() => deleteLog(log.id)} style={{
                              background: "none", border: "none", color: "var(--text3)",
                              fontSize: 14, cursor: "pointer", minHeight: "auto", padding: "2px 4px", flexShrink: 0,
                            }}>✕</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Factory floor marker */}
                {phase === "in_production" && (
                  <div style={{ display: "flex", gap: 14, paddingTop: 16 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                      background: "rgba(249,115,22,0.15)", border: "2px solid var(--accent)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 12, color: "var(--accent)", fontWeight: 800, zIndex: 1,
                    }}>→</div>
                    <div style={{
                      flex: 1, background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.3)",
                      borderRadius: 12, padding: "12px 14px", marginTop: 2,
                    }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>Entered Factory Floor</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>
                        Now in: {batch.currentDepartment?.name || "Laser Cutting"}
                      </div>
                    </div>
                  </div>
                )}

                {phase === "completed" && (
                  <div style={{ display: "flex", gap: 14, paddingTop: 16 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                      background: "rgba(34,197,94,0.15)", border: "2px solid var(--green)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 12, color: "var(--green)", fontWeight: 800, zIndex: 1,
                    }}>✓</div>
                    <div style={{
                      flex: 1, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.3)",
                      borderRadius: 12, padding: "12px 14px", marginTop: 2,
                    }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--green)" }}>Packed & Ready</div>
                      {batch.completedAt && (
                        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>
                          {new Date(batch.completedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm delete modal */}
      {confirmDelete && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%" }}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>Delete Batch?</div>
            <div style={{ fontSize: 14, color: "var(--text2)", marginBottom: 6 }}>
              <strong style={{ color: "var(--text)" }}>{batch.batchRef}</strong> — {batch.totalMeters}m {batch.fabricType?.name}
            </div>
            <div style={{ fontSize: 13, color: "var(--red)", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px 12px", marginBottom: 20 }}>
              ⚠ This will permanently delete the batch and all its journey logs.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDelete(false)} style={{
                flex: 1, background: "var(--surface2)", border: "1px solid var(--border2)",
                color: "var(--text2)", borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: "pointer",
              }}>Cancel</button>
              <button onClick={deleteBatch} disabled={deleting} style={{
                flex: 1, background: "var(--red)", border: "none",
                color: "#fff", borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: "pointer",
                opacity: deleting ? 0.6 : 1,
              }}>{deleting ? "Deleting..." : "Delete"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm move modal */}
      {confirmMove && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%" }}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>Move to Factory Floor?</div>
            <div style={{ fontSize: 14, color: "var(--text2)", marginBottom: 6 }}>
              Current balance: <strong style={{ color: "var(--accent)" }}>{currentMeters}m</strong>
            </div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 20 }}>
              This means all external processing is done and fabric is ready to enter Laser Cutting → Embroidery → Stone Fixing → QC → Cutting → Packing.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmMove(false)} style={{
                flex: 1, background: "var(--surface2)", border: "1px solid var(--border2)",
                color: "var(--text2)", borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: "pointer",
              }}>Cancel</button>
              <button onClick={moveToProduction} disabled={moving} style={{
                flex: 1, background: "var(--accent)", border: "none",
                color: "#fff", borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: "pointer",
                opacity: moving ? 0.6 : 1,
              }}>{moving ? "Moving..." : "Confirm"}</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
