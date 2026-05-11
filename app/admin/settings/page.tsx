"use client";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, Btn, SectionTitle } from "@/components/ui";
import Link from "next/link";

export default function SettingsPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [fabricTypes, setFabricTypes] = useState<any[]>([]);
  const [taskTypes, setTaskTypes] = useState<any[]>([]);
  const [newFabric, setNewFabric] = useState("");
  const [newTask, setNewTask] = useState("");

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    fetchData();
  }, [session, isPending]);

  async function fetchData() {
    const [fRes, tRes] = await Promise.all([fetch("/api/fabric-types"), fetch("/api/task-types")]);
    setFabricTypes(await fRes.json());
    setTaskTypes(await tRes.json());
  }

  async function addFabric() {
    if (!newFabric.trim()) return;
    await fetch("/api/fabric-types", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newFabric.trim() }) });
    setNewFabric(""); fetchData();
  }

  async function addTask() {
    if (!newTask.trim()) return;
    await fetch("/api/task-types", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newTask.trim() }) });
    setNewTask(""); fetchData();
  }

  async function deleteFabric(id: string) {
    await fetch("/api/fabric-types", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    fetchData();
  }

  async function deleteTask(id: string) {
    await fetch("/api/task-types", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    fetchData();
  }

  if (isPending) return <div style={{ minHeight: "100dvh", background: "var(--bg)" }} />;

  return (
    <Shell role="admin" title="Settings">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Fabric types */}
        <div>
          <SectionTitle>Fabric Types</SectionTitle>
          <Card>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <input
                value={newFabric} onChange={e => setNewFabric(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addFabric()}
                placeholder="New fabric type..."
                style={{ borderRadius: 10, padding: "11px 14px", flex: 1 }}
              />
              <button onClick={addFabric} style={{
                background: "var(--accent)", color: "#fff", border: "none",
                borderRadius: 10, padding: "11px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer", flexShrink: 0,
              }}>Add</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {fabricTypes.map(f => (
                <div key={f.id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "var(--surface2)", borderRadius: 10, padding: "11px 14px",
                }}>
                  <span style={{ fontSize: 14, color: "var(--text)" }}>{f.name}</span>
                  <button onClick={() => deleteFabric(f.id)} style={{
                    background: "none", border: "none", color: "var(--red)",
                    fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}>Remove</button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Task types */}
        <div>
          <SectionTitle>Stone Fixing Tasks</SectionTitle>
          <Card>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <input
                value={newTask} onChange={e => setNewTask(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addTask()}
                placeholder="New task type..."
                style={{ borderRadius: 10, padding: "11px 14px", flex: 1 }}
              />
              <button onClick={addTask} style={{
                background: "var(--accent)", color: "#fff", border: "none",
                borderRadius: 10, padding: "11px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer", flexShrink: 0,
              }}>Add</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {taskTypes.map(t => (
                <div key={t.id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "var(--surface2)", borderRadius: 10, padding: "11px 14px",
                }}>
                  <span style={{ fontSize: 14, color: "var(--text)" }}>{t.name}</span>
                  <button onClick={() => deleteTask(t.id)} style={{
                    background: "none", border: "none", color: "var(--red)",
                    fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}>Remove</button>
                </div>
              ))}
            </div>
          </Card>
        </div>


        {/* Logs link */}
        <div>
          <SectionTitle>System</SectionTitle>
          <Link href='/admin/logs' style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '16px', textDecoration: 'none',
          }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Production &amp; Activity Logs</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3 }}>Full audit trail of all actions</div>
            </div>
            <span style={{ color: 'var(--text3)', fontSize: 18 }}>›</span>
          </Link>
        </div>

      </div>
    </Shell>
  );
}