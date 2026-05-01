"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, SectionTitle, Badge } from "@/components/ui";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import TasksWidget from "@/components/TasksWidget";

export default function SupervisorDashboard() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, string>>({});
  const [savingAtt, setSavingAtt] = useState(false);
  const [attSaved, setAttSaved] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    setLoading(true);
    const res = await fetch("/api/supervisor-dashboard");
    const d = await res.json();
    setData(d);
    // Pre-fill attendance map from existing records
    const map: Record<string, string> = {};
    d.todayAttendance?.forEach((a: any) => { map[a.employeeId] = a.status; });
    setAttendanceMap(map);
    setLoading(false);
  }

  async function saveAttendance() {
    setSavingAtt(true);
    const records = data.activeStoneWorkersList.map((e: any) => ({
      employeeId: e.id,
      status: attendanceMap[e.id] || "absent",
    }));
    await fetch("/api/attendance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: data.today, records }),
    });
    setSavingAtt(false);
    setAttSaved(true);
    setTimeout(() => setAttSaved(false), 3000);
    fetchData();
  }

  const STATUS_OPTIONS = [
    { value: "present", label: "P", color: "var(--green)", bg: "rgba(34,197,94,0.15)" },
    { value: "half_day", label: "H", color: "var(--blue)", bg: "rgba(96,165,250,0.15)" },
    { value: "absent", label: "A", color: "var(--red)", bg: "rgba(239,68,68,0.15)" },
  ];

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  if (isPending || loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>
      Loading...
    </div>
  );

  return (
    <Shell role="supervisor" title="Dashboard" userName={session?.user?.name}>
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Date */}
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)" }}>Good morning</div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 3 }}>{today}</div>
        </div>

        {/* Today's key numbers */}
        <div>
          <SectionTitle>Today</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "16px" }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: "var(--accent)", fontVariantNumeric: "tabular-nums" }}>
                {data.totalPiecesToday}
              </div>
              <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4, fontWeight: 500 }}>Pieces Done</div>
            </div>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "16px" }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                {data.reportedCount}
                <span style={{ fontSize: 16, color: "var(--text3)", fontWeight: 500 }}>/{data.activeStoneWorkers}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4, fontWeight: 500 }}>Reported</div>
            </div>
          </div>
        </div>

        {/* Attendance summary */}
        <div>
          <SectionTitle>Attendance</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 12 }}>
            {[
              { label: "Present", value: data.presentCount, color: "var(--green)" },
              { label: "Half Day", value: data.halfDayCount, color: "var(--blue)" },
              { label: "Absent", value: data.absentCount, color: "var(--red)" },
            ].map(s => (
              <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px" }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Quick attendance marking */}
          {data.activeStoneWorkersList?.length > 0 && (
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {data.activeStoneWorkersList.map((emp: any, i: number) => {
                const status = attendanceMap[emp.id] || "absent";
                const hasReported = data.todayAttendance?.some((a: any) => a.employeeId === emp.id);
                return (
                  <div key={emp.id} style={{
                    padding: "11px 16px",
                    borderBottom: i < data.activeStoneWorkersList.length - 1 ? "1px solid var(--border)" : "none",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{emp.name}</div>
                    <div style={{ display: "flex", gap: 6 }}>
                      {STATUS_OPTIONS.map(opt => (
                        <button key={opt.value} onClick={() => setAttendanceMap(p => ({ ...p, [emp.id]: opt.value }))} style={{
                          width: 34, height: 34, borderRadius: 9, border: "none", minHeight: "auto",
                          background: status === opt.value ? opt.bg : "var(--surface2)",
                          color: status === opt.value ? opt.color : "var(--text3)",
                          fontWeight: 800, fontSize: 12, cursor: "pointer",
                          outline: status === opt.value ? `2px solid ${opt.color}` : "none",
                          outlineOffset: 1, transition: "all 0.1s",
                        }}>{opt.label}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
              <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
                <button onClick={saveAttendance} disabled={savingAtt} style={{
                  width: "100%", background: attSaved ? "rgba(34,197,94,0.15)" : "var(--accent)",
                  border: attSaved ? "1px solid rgba(34,197,94,0.3)" : "none",
                  color: attSaved ? "var(--green)" : "#fff",
                  borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 14,
                  cursor: "pointer", minHeight: "auto", transition: "all 0.2s",
                }}>
                  {attSaved ? "✓ Saved" : savingAtt ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </Card>
          )}

          {data.activeStoneWorkersList?.length === 0 && (
            <div style={{ textAlign: "center", color: "var(--text3)", fontSize: 13, padding: "16px 0" }}>
              No stone workers added yet — ask admin to add them in People
            </div>
          )}
        </div>

        {/* Missing reports alert */}
        {data.missingReports?.length > 0 && (
          <div>
            <SectionTitle>Haven't Reported Yet</SectionTitle>
            <div style={{
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: 14, padding: "14px 16px",
            }}>
              <div style={{ fontSize: 12, color: "var(--red)", fontWeight: 700, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Present but no report ({data.missingReports.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {data.missingReports.map((name: string) => (
                  <span key={name} style={{
                    background: "rgba(239,68,68,0.12)", color: "var(--red)",
                    borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 600,
                  }}>{name}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Weekly output chart */}
        <div>
          <SectionTitle>This Week's Output</SectionTitle>
          <Card>
            {data.weeklyOutput?.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", fontSize: 13, padding: "20px 0" }}>No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={data.weeklyOutput} margin={{ top: 0, right: 0, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="pieces" fill="#f97316" radius={[4, 4, 0, 0]} name="Pieces" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>


        {/* Tasks */}
        <div>
          <SectionTitle>Tasks from Admin</SectionTitle>
          <TasksWidget />
        </div>

        {/* Leaderboard */}
        {data.leaderboard?.length > 0 && (
          <div>
            <SectionTitle>This Week — Top Workers</SectionTitle>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {data.leaderboard.slice(0, 8).map((w: any, i: number) => (
                <div key={w.name} style={{
                  padding: "12px 16px",
                  borderBottom: i < Math.min(data.leaderboard.length, 8) - 1 ? "1px solid var(--border)" : "none",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{
                      width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                      background: i === 0 ? "rgba(249,115,22,0.2)" : i === 1 ? "rgba(156,163,175,0.15)" : "rgba(180,120,60,0.15)",
                      color: i === 0 ? "var(--accent)" : i === 1 ? "#9ca3af" : "#b4783c",
                      fontSize: 11, fontWeight: 800,
                    }}>{i + 1}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{w.name}</span>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: i === 0 ? "var(--accent)" : "var(--text2)" }}>
                    {w.pieces.toLocaleString("en-IN")} pcs
                  </span>
                </div>
              ))}
            </Card>
          </div>
        )}

      </div>
    </Shell>
  );
}
