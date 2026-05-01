"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Toast, Btn } from "@/components/ui";

export default function AdminStonePage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [tab, setTab] = useState<"reports" | "attendance">("reports");

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchAll();
  }, [session, isPending]);

  useEffect(() => { fetchAll(); }, [date]);

  async function fetchAll() {
    setLoading(true);
    const [rRes, eRes, aRes] = await Promise.all([
      fetch(`/api/worker-reports?date=${date}`),
      fetch("/api/employees"),
      fetch(`/api/attendance?date=${date}`),
    ]);
    const allEmps = await eRes.json();
    setReports(await rRes.json());
    setEmployees(allEmps.filter((e: any) => e.status === "active" &&
      (e.position?.toLowerCase().includes("stone") || e.user?.role === "stone_worker")));
    const attRecords = await aRes.json();
    const map: Record<string, string> = {};
    attRecords.forEach((r: any) => { map[r.employeeId] = r.status; });
    setAttendance(map);
    setLoading(false);
  }

  const byWorker: Record<string, { name: string; tasks: any[] }> = {};
  reports.forEach(r => {
    if (!byWorker[r.workerId]) byWorker[r.workerId] = { name: r.worker?.name || "Unknown", tasks: [] };
    byWorker[r.workerId].tasks.push(r);
  });
  const totalPieces = reports.reduce((sum, r) => sum + r.piecesCount, 0);

  function setStatus(empId: string, status: string) { setAttendance(p => ({ ...p, [empId]: status })); }

  async function saveAttendance() {
    setSaving(true);
    const records = employees.map(e => ({ employeeId: e.id, status: attendance[e.id] || "absent" }));
    await fetch("/api/attendance", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, records }) });
    setSaving(false); setSuccess("Attendance saved"); setTimeout(() => setSuccess(""), 3000);
  }

  const STATUS_OPTIONS = [
    { value: "present", label: "P", color: "var(--green)", bg: "rgba(34,197,94,0.15)" },
    { value: "half_day", label: "H", color: "var(--blue)", bg: "rgba(96,165,250,0.15)" },
    { value: "absent", label: "A", color: "var(--red)", bg: "rgba(239,68,68,0.15)" },
  ];

  if (isPending) return null;

  return (
    <Shell role="admin" title="Stone Fixing">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {success && <Toast message={success} />}

        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ borderRadius: 10, padding: "12px 14px" }} />

        {/* Sub tabs */}
        <div style={{ display: "flex", background: "var(--surface)", borderRadius: 12, padding: 4, gap: 4 }}>
          {(["reports", "attendance"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: "8px 0", borderRadius: 9, border: "none", cursor: "pointer",
              background: tab === t ? "var(--surface2)" : "transparent",
              color: tab === t ? "var(--text)" : "var(--text3)",
              fontWeight: 700, fontSize: 13,
              outline: tab === t ? "1px solid var(--border2)" : "none", minHeight: "auto",
            }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0" }}>Loading...</div>
        ) : tab === "reports" ? (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "14px 16px" }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)" }}>{totalPieces}</div>
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>Total Pieces</div>
              </div>
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "14px 16px" }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: "var(--blue)" }}>{Object.keys(byWorker).length}</div>
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>Workers Reported</div>
              </div>
            </div>
            {Object.keys(byWorker).length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "24px 0", fontSize: 14 }}>No reports for this date</div>
            ) : Object.entries(byWorker).map(([id, worker]) => {
              const total = worker.tasks.reduce((sum, t) => sum + t.piecesCount, 0);
              return (
                <Card key={id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{worker.name}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>{total} pcs</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {worker.tasks.map((t: any, i: number) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", background: "var(--surface2)", borderRadius: 10, padding: "10px 12px" }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{t.taskType?.name}</div>
                          <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 2 }}>{t.fabricType?.name}</div>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>{t.piecesCount}</div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {[
                { label: "Present", value: employees.filter(e => attendance[e.id] === "present").length, color: "var(--green)" },
                { label: "Half Day", value: employees.filter(e => attendance[e.id] === "half_day").length, color: "var(--blue)" },
                { label: "Absent", value: employees.filter(e => !attendance[e.id] || attendance[e.id] === "absent").length, color: "var(--red)" },
              ].map(s => (
                <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                </div>
              ))}
            </div>
            {employees.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "24px 0", fontSize: 14 }}>No stone workers found in People section</div>
            ) : (
              <>
                <Card style={{ padding: 0, overflow: "hidden" }}>
                  {employees.map((emp, i) => {
                    const status = attendance[emp.id] || "absent";
                    return (
                      <div key={emp.id} style={{ padding: "12px 16px", borderBottom: i < employees.length - 1 ? "1px solid var(--border)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{emp.name}</div>
                        <div style={{ display: "flex", gap: 6 }}>
                          {STATUS_OPTIONS.map(opt => (
                            <button key={opt.value} onClick={() => setStatus(emp.id, opt.value)} style={{
                              width: 36, height: 36, borderRadius: 10, border: "none", minHeight: "auto",
                              background: status === opt.value ? opt.bg : "var(--surface2)",
                              color: status === opt.value ? opt.color : "var(--text3)",
                              fontWeight: 800, fontSize: 13, cursor: "pointer",
                              outline: status === opt.value ? `2px solid ${opt.color}` : "none", outlineOffset: 1,
                            }}>{opt.label}</button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </Card>
                <Btn onClick={saveAttendance} disabled={saving}>{saving ? "Saving..." : "Save Attendance"}</Btn>
              </>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
