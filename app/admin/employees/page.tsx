"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Field, Btn, Toast, ErrorBanner, Badge, SectionTitle } from "@/components/ui";

type Tab = "employees" | "attendance";
type AttView = "daily" | "monthly";

const POSITIONS = ["Supervisor", "Stone Worker", "Embroidery Worker", "Laser Operator", "QC Inspector", "Cutter", "Packer", "Accountant", "Manager", "Other"];
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  present:  { label: "Present",  color: "var(--green)", bg: "rgba(34,197,94,0.15)" },
  half_day: { label: "Half Day", color: "var(--blue)",  bg: "rgba(96,165,250,0.15)" },
  absent:   { label: "Absent",   color: "var(--red)",   bg: "rgba(239,68,68,0.15)" },
  none:     { label: "—",        color: "var(--text3)", bg: "var(--surface2)" },
};

export default function PeoplePage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("employees");

  // Employee state
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [filterPosition, setFilterPosition] = useState("all");
  const [filterStatus, setFilterStatus] = useState("active");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const emptyForm = { name: "", phone: "", position: "", departmentId: "", employmentType: "permanent", payType: "monthly", payRate: "", dateJoined: "", notes: "" };
  const [form, setForm] = useState(emptyForm);

  // Attendance state
  const [attView, setAttView] = useState<AttView>("daily");
  const [attDate, setAttDate] = useState(new Date().toISOString().split("T")[0]);
  const [attMonth, setAttMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedWorker, setSelectedWorker] = useState("");
  const [dailyRecords, setDailyRecords] = useState<any[]>([]);
  const [monthlyRecords, setMonthlyRecords] = useState<any[]>([]);
  const [attLoading, setAttLoading] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  useEffect(() => { if (tab === "attendance" && attView === "daily") fetchDaily(); }, [attDate, tab, attView]);
  useEffect(() => { if (tab === "attendance" && attView === "monthly" && selectedWorker) fetchMonthly(); }, [attMonth, selectedWorker, tab, attView]);

  async function fetchData() {
    setLoading(true);
    const [eRes, dRes] = await Promise.all([fetch("/api/employees"), fetch("/api/departments")]);
    const emps = await eRes.json();
    setEmployees(emps);
    setDepartments(await dRes.json());
    const stoneWorkers = emps.filter((e: any) => e.status === "active" && (e.position?.toLowerCase().includes("stone") || e.user?.role === "stone_worker"));
    if (stoneWorkers.length > 0 && !selectedWorker) setSelectedWorker(stoneWorkers[0].id);
    setLoading(false);
  }

  async function fetchDaily() {
    setAttLoading(true);
    const res = await fetch(`/api/attendance?date=${attDate}`);
    setDailyRecords(await res.json());
    setAttLoading(false);
  }

  async function fetchMonthly() {
    setAttLoading(true);
    const res = await fetch(`/api/attendance?employeeId=${selectedWorker}&month=${attMonth}`);
    setMonthlyRecords(await res.json());
    setAttLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSubmitting(true); setError("");
    try {
      const payload = { ...form, payRate: form.payRate ? parseFloat(form.payRate) : null };
      const res = editingId
        ? await fetch("/api/employees", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingId, ...payload }) })
        : await fetch("/api/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (res.ok) {
        setSuccess(editingId ? "Updated" : "Employee added");
        setShowForm(false); setEditingId(null); setForm(emptyForm);
        fetchData(); setTimeout(() => setSuccess(""), 3000);
      } else { const d = await res.json(); setError(d.error || "Failed"); }
    } finally { setSubmitting(false); }
  }

  async function toggleStatus(emp: any) {
    await fetch("/api/employees", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: emp.id, status: emp.status === "active" ? "inactive" : "active" }) });
    fetchData();
  }


  async function hardDelete(emp: any) {
    setDeleting(true);
    const res = await fetch('/api/employees', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: emp.id }),
    });
    const data = await res.json();
    setDeleting(false);
    setDeleteTarget(null);
    if (data.hasHistory) {
      setError('This employee has records. Deactivate instead of deleting.');
    } else {
      setSuccess('Employee deleted');
      fetchData();
      setTimeout(() => setSuccess(''), 3000);
    }
  }

  function startEdit(emp: any) {
    setForm({ name: emp.name || "", phone: emp.phone || "", position: emp.position || "", departmentId: emp.departmentId || "", employmentType: emp.employmentType || "permanent", payType: emp.payType || "monthly", payRate: emp.payRate?.toString() || "", dateJoined: emp.dateJoined || "", notes: emp.notes || "" });
    setEditingId(emp.id); setShowForm(true);
  }

  function buildCalendar() {
    const [year, mon] = attMonth.split("-").map(Number);
    const daysInMonth = new Date(year, mon, 0).getDate();
    const firstDay = new Date(year, mon - 1, 1).getDay();
    const recordMap: Record<string, string> = {};
    monthlyRecords.forEach(r => { recordMap[r.date] = r.status; });
    const days: any[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${attMonth}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, date: dateStr, status: recordMap[dateStr] || "none" });
    }
    return days;
  }

  const allPositions = [...new Set(employees.map(e => e.position).filter(Boolean))];
  const filtered = employees.filter(e => {
    if (filterStatus !== "all" && e.status !== filterStatus) return false;
    if (filterPosition !== "all" && e.position !== filterPosition) return false;
    return true;
  });
  const stoneWorkers = employees.filter((e: any) => e.status === "active" && (e.position?.toLowerCase().includes("stone") || e.user?.role === "stone_worker"));
  const selectedEmp = stoneWorkers.find(e => e.id === selectedWorker);
  const calDays = buildCalendar().filter(Boolean) as any[];
  const mPresent = calDays.filter(d => d.status === "present").length;
  const mHalf = calDays.filter(d => d.status === "half_day").length;
  const mAbsent = calDays.filter(d => d.status === "absent").length;

  if (isPending || loading) return <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;

  return (
    <Shell role="admin" title="People">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}
        {error && <ErrorBanner message={error} />}

        {/* Sub-tab toggle */}
        <div style={{ display: "flex", background: "var(--surface)", borderRadius: 12, padding: 4, gap: 4 }}>
          {(["employees", "attendance"] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", cursor: "pointer", minHeight: "auto",
              background: tab === t ? "var(--surface2)" : "transparent",
              color: tab === t ? "var(--text)" : "var(--text3)",
              fontWeight: 700, fontSize: 13,
              outline: tab === t ? "1px solid var(--border2)" : "none",
            }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          ))}
        </div>

        {/* ── EMPLOYEES TAB ── */}
        {tab === "employees" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {[
                { label: "Active", value: employees.filter(e => e.status === "active").length, color: "var(--accent)" },
                { label: "Inactive", value: employees.filter(e => e.status === "inactive").length, color: "var(--text2)" },
                { label: "Total", value: employees.length, color: "var(--blue)" },
              ].map(s => (
                <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <Btn onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyForm); }} variant={showForm ? "ghost" : "primary"}>
              {showForm ? "Cancel" : "+ Add Employee"}
            </Btn>

            {showForm && (
              <Card>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>{editingId ? "Edit Employee" : "New Employee"}</div>
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <Field label="Name *">
                    <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Full name" required style={{ borderRadius: 10, padding: "12px 14px" }} />
                  </Field>
                  <Field label="Phone">
                    <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91 XXXXX XXXXX" type="tel" style={{ borderRadius: 10, padding: "12px 14px" }} />
                  </Field>
                  <Field label="Position">
                    <input value={form.position} onChange={e => setForm(p => ({ ...p, position: e.target.value }))} placeholder="e.g. Stone Worker, Supervisor..." list="positions-list" style={{ borderRadius: 10, padding: "12px 14px" }} />
                    <datalist id="positions-list">{POSITIONS.map(p => <option key={p} value={p} />)}</datalist>
                  </Field>
                  <Field label="Department">
                    <select value={form.departmentId} onChange={e => setForm(p => ({ ...p, departmentId: e.target.value }))} style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                      <option value="">No specific dept</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </Field>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <Field label="Employment">
                      <select value={form.employmentType} onChange={e => setForm(p => ({ ...p, employmentType: e.target.value }))} style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                        <option value="permanent">Permanent</option>
                        <option value="daily_wage">Daily Wage</option>
                        <option value="contract">Contract</option>
                      </select>
                    </Field>
                    <Field label="Pay Type">
                      <select value={form.payType} onChange={e => setForm(p => ({ ...p, payType: e.target.value }))} style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                        <option value="monthly">Monthly</option>
                        <option value="daily">Daily</option>
                      </select>
                    </Field>
                  </div>
                  <Field label={`Pay Rate (₹ ${form.payType === "monthly" ? "per month" : "per day"})`}>
                    <input type="number" value={form.payRate} onChange={e => setForm(p => ({ ...p, payRate: e.target.value }))} placeholder="0" style={{ borderRadius: 10, padding: "12px 14px" }} />
                  </Field>
                  <Field label="Date Joined">
                    <input type="date" value={form.dateJoined} onChange={e => setForm(p => ({ ...p, dateJoined: e.target.value }))} style={{ borderRadius: 10, padding: "12px 14px" }} />
                  </Field>
                  <Field label="Notes">
                    <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="Any notes..." style={{ borderRadius: 10, padding: "12px 14px", resize: "none" }} />
                  </Field>
                  <Btn type="submit" disabled={submitting}>{submitting ? "Saving..." : editingId ? "Update" : "Add Employee"}</Btn>
                </form>
              </Card>
            )}

            {/* Filters */}
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
              {["all", "active", "inactive"].map(s => (
                <button key={s} onClick={() => setFilterStatus(s)} style={{
                  flexShrink: 0, background: filterStatus === s ? "var(--accent)" : "var(--surface)",
                  border: filterStatus === s ? "none" : "1px solid var(--border)",
                  color: filterStatus === s ? "#fff" : "var(--text2)",
                  borderRadius: 20, padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
              ))}
              <div style={{ width: 1, background: "var(--border)", flexShrink: 0 }} />
              {["all", ...allPositions].map(p => (
                <button key={p} onClick={() => setFilterPosition(p)} style={{
                  flexShrink: 0, background: filterPosition === p ? "rgba(96,165,250,0.2)" : "var(--surface)",
                  border: filterPosition === p ? "1px solid var(--blue)" : "1px solid var(--border)",
                  color: filterPosition === p ? "var(--blue)" : "var(--text2)",
                  borderRadius: 20, padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}>{p === "all" ? "All Roles" : p}</button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No employees found</div>
            ) : (
              <Card style={{ padding: 0, overflow: "hidden" }}>
                {filtered.map((emp, i) => (
                  <div key={emp.id} style={{ padding: "14px 16px", borderBottom: i < filtered.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 14, fontWeight: 700 }}>{emp.name}</span>
                          <Badge label={emp.status} color={emp.status === "active" ? "green" : "gray"} />
                        </div>
                        {emp.position && <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 3, fontWeight: 600 }}>{emp.position}</div>}
                        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3, display: "flex", gap: 10, flexWrap: "wrap" }}>
                          {emp.department && <span>{emp.department.name}</span>}
                          {emp.phone && <span>{emp.phone}</span>}
                          {emp.payRate && <span>₹{emp.payRate.toLocaleString("en-IN")}/{emp.payType === "monthly" ? "mo" : "day"}</span>}
                          {emp.dateJoined && <span>Joined {new Date(emp.dateJoined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
                        </div>
                        {emp.notes && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4, fontStyle: "italic" }}>{emp.notes}</div>}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginLeft: 12, flexShrink: 0 }}>
                        <button onClick={() => startEdit(emp)} style={{ background: "var(--surface2)", border: "1px solid var(--border2)", color: "var(--text2)", fontSize: 11, fontWeight: 600, padding: "5px 10px", borderRadius: 8, cursor: "pointer", minHeight: "auto" }}>Edit</button>
                        <button onClick={() => toggleStatus(emp)} style={{
                          background: emp.status === "active" ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)",
                          border: emp.status === "active" ? "1px solid rgba(239,68,68,0.3)" : "1px solid rgba(34,197,94,0.3)",
                          color: emp.status === "active" ? "var(--red)" : "var(--green)",
                          fontSize: 11, fontWeight: 600, padding: "5px 10px", borderRadius: 8, cursor: "pointer", minHeight: "auto",
                        }}>{emp.status === "active" ? "Deactivate" : "Activate"}</button>
                      </div>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}

        {/* ── ATTENDANCE TAB ── */}
        {tab === "attendance" && (
          <>
            {/* Daily / Monthly toggle */}
            <div style={{ display: "flex", background: "var(--surface2)", borderRadius: 10, padding: 3, gap: 3 }}>
              {(["daily", "monthly"] as AttView[]).map(v => (
                <button key={v} onClick={() => setAttView(v)} style={{
                  flex: 1, padding: "7px 0", borderRadius: 8, border: "none", cursor: "pointer", minHeight: "auto",
                  background: attView === v ? "var(--surface)" : "transparent",
                  color: attView === v ? "var(--text)" : "var(--text3)",
                  fontWeight: 700, fontSize: 12,
                  outline: attView === v ? "1px solid var(--border2)" : "none",
                }}>{v.charAt(0).toUpperCase() + v.slice(1)}</button>
              ))}
            </div>

            {/* DAILY */}
            {attView === "daily" && (
              <>
                <input type="date" value={attDate} onChange={e => setAttDate(e.target.value)} style={{ borderRadius: 10, padding: "12px 14px" }} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[
                    { label: "Present", value: dailyRecords.filter(r => r.status === "present").length, color: "var(--green)" },
                    { label: "Half Day", value: dailyRecords.filter(r => r.status === "half_day").length, color: "var(--blue)" },
                    { label: "Absent", value: dailyRecords.filter(r => r.status === "absent").length, color: "var(--red)" },
                  ].map(s => (
                    <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
                      <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                      <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
                {attLoading ? (
                  <div style={{ textAlign: "center", color: "var(--text3)", padding: "24px 0" }}>Loading...</div>
                ) : dailyRecords.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0", fontSize: 14 }}>No attendance recorded for this date</div>
                ) : (
                  <Card style={{ padding: 0, overflow: "hidden" }}>
                    {dailyRecords.map((r: any, i: number) => {
                      const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.none;
                      return (
                        <div key={r.id} style={{ padding: "13px 16px", borderBottom: i < dailyRecords.length - 1 ? "1px solid var(--border)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 600 }}>{r.employee?.name || "Unknown"}</div>
                            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{r.source === "auto" ? "Auto (from report)" : "Marked by supervisor"}</div>
                          </div>
                          <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>{cfg.label}</span>
                        </div>
                      );
                    })}
                  </Card>
                )}
              </>
            )}

            {/* MONTHLY */}
            {attView === "monthly" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Month</label>
                    <input type="month" value={attMonth} onChange={e => setAttMonth(e.target.value)} style={{ borderRadius: 10, padding: "12px 14px" }} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Worker</label>
                    <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)} style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                      {stoneWorkers.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </div>
                </div>

                {stoneWorkers.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0", fontSize: 14 }}>No stone workers found</div>
                ) : (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                      {[
                        { label: "Present", value: mPresent, color: "var(--green)" },
                        { label: "Half", value: mHalf, color: "var(--blue)" },
                        { label: "Absent", value: mAbsent, color: "var(--red)" },
                        { label: "Unmarked", value: calDays.filter(d => d.status === "none").length, color: "var(--text3)" },
                      ].map(s => (
                        <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 12px" }}>
                          <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</div>
                          <div style={{ fontSize: 10, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                        </div>
                      ))}
                    </div>

                    <Card>
                      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>
                        {selectedEmp?.name} — {new Date(attMonth + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 6 }}>
                        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
                          <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text3)", padding: "3px 0" }}>{d}</div>
                        ))}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
                        {buildCalendar().map((day, i) => {
                          if (!day) return <div key={`e-${i}`} />;
                          const cfg = STATUS_CONFIG[day.status];
                          const isToday = day.date === new Date().toISOString().split("T")[0];
                          return (
                            <div key={day.date} style={{
                              aspectRatio: "1", borderRadius: 7, background: cfg.bg,
                              border: isToday ? "2px solid var(--accent)" : "1px solid transparent",
                              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1,
                            }}>
                              <span style={{ fontSize: 10, fontWeight: 600, color: "var(--text2)" }}>{day.day}</span>
                              <span style={{ fontSize: 8, fontWeight: 800, color: cfg.color }}>{cfg.label === "—" ? "" : cfg.label.charAt(0)}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                          <div key={key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <div style={{ width: 10, height: 10, borderRadius: 3, background: cfg.bg, border: `1px solid ${cfg.color}` }} />
                            <span style={{ fontSize: 11, color: "var(--text2)" }}>{key === "none" ? "Unmarked" : key === "half_day" ? "Half Day" : key.charAt(0).toUpperCase() + key.slice(1)}</span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

        {/* Delete confirmation modal */}
        {deleteTarget && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
          }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24, maxWidth: 340, width: '100%' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', marginBottom: 10 }}>Delete Employee?</div>
              <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 6 }}>
                You are about to permanently delete <strong style={{ color: 'var(--text)' }}>{deleteTarget.name}</strong>.
              </div>
              <div style={{ fontSize: 13, color: 'var(--red)', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '10px 12px', marginBottom: 20 }}>
                ⚠ This cannot be undone. If they have attendance or report history, deactivate instead.
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setDeleteTarget(null)} style={{
                  flex: 1, background: 'var(--surface2)', border: '1px solid var(--border2)',
                  color: 'var(--text2)', borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer',
                }}>Cancel</button>
                <button onClick={() => hardDelete(deleteTarget)} disabled={deleting} style={{
                  flex: 1, background: 'var(--red)', border: 'none',
                  color: '#fff', borderRadius: 12, padding: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer',
                  opacity: deleting ? 0.6 : 1,
                }}>{deleting ? 'Deleting...' : 'Delete'}</button>
              </div>
            </div>
          </div>
        )}
    </Shell>
  );
}
