"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, SectionTitle } from "@/components/ui";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  present:  { label: "Present",  color: "var(--green)", bg: "rgba(34,197,94,0.15)" },
  half_day: { label: "Half Day", color: "var(--blue)",  bg: "rgba(96,165,250,0.15)" },
  absent:   { label: "Absent",   color: "var(--red)",   bg: "rgba(239,68,68,0.15)" },
};

export default function SupervisorAttendanceHistory() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
  }, [session, isPending]);

  useEffect(() => { fetchRecords(); }, [date]);

  async function fetchRecords() {
    setLoading(true);
    const res = await fetch(`/api/attendance?date=${date}`);
    setRecords(await res.json());
    setLoading(false);
  }

  const presentCount = records.filter(r => r.status === "present").length;
  const halfCount = records.filter(r => r.status === "half_day").length;
  const absentCount = records.filter(r => r.status === "absent").length;

  if (isPending) return null;

  return (
    <Shell role="supervisor" title="History">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text)" }}>Attendance History</div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ borderRadius: 10, padding: "12px 14px" }} />
        </div>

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

        {loading ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0" }}>Loading...</div>
        ) : records.length === 0 ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0", fontSize: 14 }}>No records for this date</div>
        ) : (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {records.map((r: any, i: number) => {
              const cfg = STATUS_CONFIG[r.status] || { label: r.status, color: "var(--text2)", bg: "var(--surface2)" };
              return (
                <div key={r.id} style={{
                  padding: "13px 16px",
                  borderBottom: i < records.length - 1 ? "1px solid var(--border)" : "none",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{r.employee?.name || "Unknown"}</div>
                  <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>
                    {cfg.label}
                  </span>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </Shell>
  );
}
