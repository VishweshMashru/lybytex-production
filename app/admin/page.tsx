"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, StatCard, SectionTitle, Badge } from "@/components/ui";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, FunnelChart, Funnel, LabelList, Cell, Legend,
} from "recharts";

const COLORS = ["#f97316","#3b82f6","#22c55e","#a855f7","#f59e0b","#ec4899"];

export default function AdminOverview() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(7);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetch(`/api/dashboard?days=${days}`).then(r => r.json()).then(d => { setDashboard(d); setLoading(false); });
  }, [session, isPending, days]);

  const deptMap: Record<string, string> = {};
  dashboard?.allDepts?.forEach((d: any) => { deptMap[d.id] = d.name; });

  const throughputData = dashboard?.deptThroughput?.map((row: any) => ({
    name: (deptMap[row.deptId] || "").slice(0, 8),
    pieces: Number(row.totalPieces),
    rework: Number(row.totalRework),
  })) || [];

  const dailyByDate: Record<string, any> = {};
  dashboard?.dailyOutput?.forEach((row: any) => {
    if (!dailyByDate[row.date]) dailyByDate[row.date] = { date: new Date(row.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
    dailyByDate[row.date][deptMap[row.deptId] || row.deptId] = Number(row.pieces);
  });
  const dailyChartData = Object.values(dailyByDate);

  const funnelData = dashboard?.allDepts?.map((dept: any, i: number) => {
    const match = dashboard.funnelData?.find((f: any) => f.deptId === dept.id);
    return { name: dept.name, value: match ? Math.round(Number(match.avgPieces)) : 0, fill: COLORS[i % COLORS.length] };
  }) || [];

  const deptNames = dashboard?.allDepts?.map((d: any) => d.name) || [];
  const activeCount = dashboard?.batchStats?.find((s: any) => s.status === "active")?.count || 0;
  const completedCount = dashboard?.batchStats?.find((s: any) => s.status === "completed")?.count || 0;

  if (isPending) return <div style={{ minHeight: "100dvh", background: "var(--bg)" }} />;

  return (
    <Shell role="admin" title="Dashboard">
      <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 20, maxWidth: 600, margin: "0 auto" }}>

        {/* Day filter */}
        <div style={{ display: "flex", gap: 8 }}>
          {[7, 14, 30].map(d => (
            <button key={d} onClick={() => setDays(d)} style={{
              background: days === d ? "var(--accent)" : "var(--surface)",
              border: days === d ? "none" : "1px solid var(--border)",
              color: days === d ? "#fff" : "var(--text2)",
              borderRadius: 20, padding: "6px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}>{d}d</button>
          ))}
        </div>

        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <StatCard label="Active Batches" value={loading ? "—" : activeCount} color="var(--accent)" />
          <StatCard label="Completed" value={loading ? "—" : completedCount} color="var(--green)" />
          <StatCard label="Departments" value={loading ? "—" : dashboard?.allDepts?.length || 0} color="var(--blue)" />
          <StatCard label="Reports Today" value={loading ? "—" : dashboard?.workerSummary?.length || 0} color="var(--purple)" />
        </div>

        {/* Live batch map */}
        <div>
          <SectionTitle>Live Batch Map</SectionTitle>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {loading ? (
              <div style={{ padding: 20, color: "var(--text3)", fontSize: 14, textAlign: "center" }}>Loading...</div>
            ) : !dashboard?.activeBatches?.length ? (
              <div style={{ padding: 20, color: "var(--text3)", fontSize: 14, textAlign: "center" }}>No active batches</div>
            ) : dashboard.activeBatches.map((b: any, i: number) => (
              <div key={b.id} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "14px 16px",
                borderBottom: i < dashboard.activeBatches.length - 1 ? "1px solid var(--border)" : "none",
              }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{b.batchRef}</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{b.fabricType?.name} · {b.totalMeters}m</div>
                </div>
                <Badge label={b.currentDepartment?.name || "Incoming"} color="orange" />
              </div>
            ))}
          </Card>
        </div>

        {/* Dept throughput */}
        <div>
          <SectionTitle>Throughput — last {days} days</SectionTitle>
          <Card>
            {loading ? <div style={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text3)" }}>Loading...</div> : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={throughputData} margin={{ top: 0, right: 0, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="pieces" name="Pieces" fill="#f97316" radius={[4,4,0,0]} />
                  <Bar dataKey="rework" name="Rework" fill="#7c3912" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

        {/* Daily line chart */}
        <div>
          <SectionTitle>Daily Output by Dept</SectionTitle>
          <Card>
            {loading ? <div style={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text3)" }}>Loading...</div> : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dailyChartData} margin={{ top: 0, right: 0, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                  {deptNames.map((name: string, i: number) => (
                    <Line key={name} type="monotone" dataKey={name} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

        {/* Funnel */}
        <div>
          <SectionTitle>Avg Pieces Through Flow</SectionTitle>
          <Card>
            {loading ? <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text3)" }}>Loading...</div> : (
              <ResponsiveContainer width="100%" height={220}>
                <FunnelChart>
                  <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 12 }} />
                  <Funnel dataKey="value" data={funnelData} isAnimationActive>
                    <LabelList position="center" fill="#fff" stroke="none" dataKey="name" style={{ fontSize: 11, fontWeight: 600 }} />
                    {funnelData.map((entry: any, i: number) => <Cell key={i} fill={entry.fill} />)}
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

      </div>
    </Shell>
  );
}
