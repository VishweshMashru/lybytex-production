"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, SectionTitle } from "@/components/ui";

type ViewMode = "daily" | "monthly";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  present:  { label: "P", color: "var(--green)", bg: "rgba(34,197,94,0.15)" },
  half_day: { label: "H", color: "var(--blue)",  bg: "rgba(96,165,250,0.15)" },
  absent:   { label: "A", color: "var(--red)",   bg: "rgba(239,68,68,0.15)" },
  none:     { label: "—", color: "var(--text3)", bg: "var(--surface2)" },
};

export default function AttendanceHistoryPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("daily");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [selectedWorker, setSelectedWorker] = useState<string>("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [dailyRecords, setDailyRecords] = useState<any[]>([]);
  const [monthlyRecords, setMonthlyRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchEmployees();
  }, [session, isPending]);

  useEffect(() => {
    if (view === "daily") fetchDaily();
  }, [date, view]);

  useEffect(() => {
    if (view === "monthly" && selectedWorker) fetchMonthly();
  }, [month, selectedWorker, view]);

  async function fetchEmployees() {
    setLoading(true);
    const res = await fetch("/api/employees");
    const all = await res.json();
    const stoneWorkers = all.filter((e: any) =>
      e.status === "active" &&
      (e.position?.toLowerCase().includes("stone") || e.user?.role === "stone_worker")
    );
    setEmployees(stoneWorkers);
    if (stoneWorkers.length > 0) setSelectedWorker(stoneWorkers[0].id);
    setLoading(false);
    fetchDaily();
  }

  async function fetchDaily() {
    setLoading(true);
    const res = await fetch(`/api/attendance?date=${date}`);
    setDailyRecords(await res.json());
    setLoading(false);
  }

  async function fetchMonthly() {
    if (!selectedWorker) return;
    setLoading(true);
    const res = await fetch(`/api/attendance?employeeId=${selectedWorker}&month=${month}`);
    setMonthlyRecords(await res.json());
    setLoading(false);
  }

  // Build calendar grid for monthly view
  function buildCalendar() {
    const [year, mon] = month.split("-").map(Number);
    const daysInMonth = new Date(year, mon, 0).getDate();
    const firstDay = new Date(year, mon - 1, 1).getDay(); // 0=Sun

    const recordMap: Record<string, string> = {};
    monthlyRecords.forEach(r => { recordMap[r.date] = r.status; });

    const days = [];
    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${month}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, date: dateStr, status: recordMap[dateStr] || "none" });
    }
    return days;
  }

  // Daily summary stats
  const presentCount = dailyRecords.filter(r => r.status === "present").length;
  const halfCount = dailyRecords.filter(r => r.status === "half_day").length;
  const absentCount = dailyRecords.filter(r => r.status === "absent").length;

  // Monthly summary stats
  const calendarDays = buildCalendar().filter(d => d !== null) as any[];
  const mPresent = calendarDays.filter(d => d.status === "present").length;
  const mHalf = calendarDays.filter(d => d.status === "half_day").length;
  const mAbsent = calendarDays.filter(d => d.status === "absent").length;
  const mUnmarked = calendarDays.filter(d => d.status === "none").length;

  const selectedEmp = employees.find(e => e.id === selectedWorker);

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>
      Loading...
    </div>
  );

  return (
    <Shell role="admin" title="Attendance">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* View toggle */}
        <div style={{ display: "flex", background: "var(--surface)", borderRadius: 12, padding: 4, gap: 4 }}>
          {(["daily", "monthly"] as ViewMode[]).map(v => (
            <button key={v} onClick={() => setView(v)} style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", cursor: "pointer",
              background: view === v ? "var(--surface2)" : "transparent",
              color: view === v ? "var(--text)" : "var(--text3)",
              fontWeight: 700, fontSize: 13, minHeight: "auto",
              outline: view === v ? "1px solid var(--border2)" : "none",
            }}>
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>

        {/* DAILY VIEW */}
        {view === "daily" && (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                style={{ borderRadius: 10, padding: "12px 14px" }} />
            </div>

            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {[
                { label: "Present", value: presentCount, color: "var(--green)" },
                { label: "Half Day", value: halfCount, color: "var(--blue)" },
                { label: "Absent", value: absentCount, color: "var(--red)" },
              ].map(s => (
                <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {dailyRecords.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0", fontSize: 14 }}>
                No attendance recorded for this date
              </div>
            ) : (
              <Card style={{ padding: 0, overflow: "hidden" }}>
                {dailyRecords.map((r: any, i: number) => {
                  const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.none;
                  return (
                    <div key={r.id} style={{
                      padding: "13px 16px",
                      borderBottom: i < dailyRecords.length - 1 ? "1px solid var(--border)" : "none",
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                    }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{r.employee?.name || "Unknown"}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
                          {r.source === "auto" ? "Auto (from report)" : `Marked by ${r.markedBy?.name || "supervisor"}`}
                        </div>
                      </div>
                      <span style={{
                        background: cfg.bg, color: cfg.color,
                        borderRadius: 8, padding: "5px 14px",
                        fontSize: 12, fontWeight: 800, letterSpacing: "0.5px",
                      }}>
                        {r.status === "half_day" ? "Half Day" : r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                      </span>
                    </div>
                  );
                })}
              </Card>
            )}
          </>
        )}

        {/* MONTHLY VIEW */}
        {view === "monthly" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Month</label>
                <input type="month" value={month} onChange={e => setMonth(e.target.value)}
                  style={{ borderRadius: 10, padding: "12px 14px" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Worker</label>
                <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)}
                  style={{ borderRadius: 10, padding: "12px 14px", appearance: "none" }}>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
            </div>

            {employees.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0", fontSize: 14 }}>
                No stone workers found
              </div>
            ) : (
              <>
                {/* Monthly stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {[
                    { label: "Present", value: mPresent, color: "var(--green)" },
                    { label: "Half", value: mHalf, color: "var(--blue)" },
                    { label: "Absent", value: mAbsent, color: "var(--red)" },
                    { label: "Unmarked", value: mUnmarked, color: "var(--text3)" },
                  ].map(s => (
                    <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 12px" }}>
                      <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                      <div style={{ fontSize: 10, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Calendar grid */}
                <Card>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 14 }}>
                    {selectedEmp?.name} — {new Date(month + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                  </div>

                  {/* Day headers */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 4 }}>
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                      <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text3)", padding: "4px 0" }}>{d}</div>
                    ))}
                  </div>

                  {/* Calendar cells */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
                    {buildCalendar().map((day, i) => {
                      if (!day) return <div key={`empty-${i}`} />;
                      const cfg = STATUS_CONFIG[day.status];
                      const isToday = day.date === new Date().toISOString().split("T")[0];
                      return (
                        <div key={day.date} style={{
                          aspectRatio: "1", borderRadius: 8,
                          background: cfg.bg,
                          border: isToday ? "2px solid var(--accent)" : "1px solid transparent",
                          display: "flex", flexDirection: "column",
                          alignItems: "center", justifyContent: "center", gap: 1,
                        }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text2)" }}>{day.day}</span>
                          <span style={{ fontSize: 9, fontWeight: 800, color: cfg.color }}>{cfg.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                      <div key={key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <div style={{ width: 10, height: 10, borderRadius: 3, background: cfg.bg, border: `1px solid ${cfg.color}` }} />
                        <span style={{ fontSize: 11, color: "var(--text2)" }}>
                          {key === "none" ? "Unmarked" : key === "half_day" ? "Half Day" : key.charAt(0).toUpperCase() + key.slice(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </>
        )}

      </div>
    </Shell>
  );
}
