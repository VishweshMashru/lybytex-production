"use client";
import { useState, useEffect, useCallback } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import { Card, SectionTitle } from "@/components/ui";

type LogType = "production" | "activity";

const ACTION_COLORS: Record<string, string> = {
  BATCH_CREATED: "var(--blue)",
  BATCH_COMPLETED: "var(--green)",
  HANDOFF_LOGGED: "var(--accent)",
  EMPLOYEE_ADDED: "var(--purple)",
  EMPLOYEE_UPDATED: "var(--text2)",
  EMPLOYEE_STATUS_CHANGED: "var(--blue)",
  EMPLOYEE_DELETED: "var(--red)",
  WORKER_REPORT_SUBMITTED: "var(--accent)",
  ATTENDANCE_MARKED: "var(--green)",
};

const ACTION_ICONS: Record<string, string> = {
  BATCH_CREATED: "⊞",
  BATCH_COMPLETED: "✓",
  HANDOFF_LOGGED: "→",
  EMPLOYEE_ADDED: "◉",
  EMPLOYEE_UPDATED: "✎",
  EMPLOYEE_STATUS_CHANGED: "◈",
  EMPLOYEE_DELETED: "✕",
  WORKER_REPORT_SUBMITTED: "📋",
  ATTENDANCE_MARKED: "✓",
};

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function LogsPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [logType, setLogType] = useState<LogType>("production");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
  }, [session, isPending]);

  useEffect(() => {
    setItems([]);
    setCursor(null);
    setHasMore(false);
    fetchLogs(null, true);
  }, [logType]);

  async function fetchLogs(cursorVal: string | null, reset = false) {
    if (reset) setLoading(true); else setLoadingMore(true);
    const url = `/api/logs?type=${logType}${cursorVal ? `&cursor=${encodeURIComponent(cursorVal)}` : ""}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.items) { if (reset) setLoading(false); else setLoadingMore(false); return; }
    setItems(prev => reset ? data.items : [...prev, ...data.items]);
    setCursor(data.nextCursor);
    setHasMore(data.hasMore);
    if (reset) setLoading(false); else setLoadingMore(false);
  }

  if (isPending) return null;

  return (
    <Shell role="admin" title="Logs">
      <div style={{ padding: "20px 16px", maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Type toggle */}
        <div style={{ display: "flex", background: "var(--surface)", borderRadius: 12, padding: 4, gap: 4 }}>
          {(["production", "activity"] as LogType[]).map(t => (
            <button key={t} onClick={() => setLogType(t)} style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", cursor: "pointer", minHeight: "auto",
              background: logType === t ? "var(--surface2)" : "transparent",
              color: logType === t ? "var(--text)" : "var(--text3)",
              fontWeight: 700, fontSize: 13,
              outline: logType === t ? "1px solid var(--border2)" : "none",
            }}>
              {t === "production" ? "Production" : "Activity"}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0" }}>Loading...</div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0", fontSize: 14 }}>No logs yet</div>
        ) : (
          <>
            {/* PRODUCTION LOGS */}
            {logType === "production" && (
              <Card style={{ padding: 0, overflow: "hidden" }}>
                {items.map((log: any, i: number) => (
                  <div key={log.id} style={{
                    padding: "14px 16px",
                    borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none",
                  }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {/* Batch ref + fabric */}
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>
                            {log.batch?.batchRef || "Unknown batch"}
                          </span>
                          <span style={{ fontSize: 11, color: "var(--text3)" }}>·</span>
                          <span style={{ fontSize: 12, color: "var(--text2)" }}>{log.batch?.fabricType?.name}</span>
                        </div>
                        {/* Flow */}
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 12, color: "var(--text2)", background: "var(--surface2)", borderRadius: 6, padding: "2px 8px" }}>
                            {log.fromDepartment?.name || "Incoming"}
                          </span>
                          <span style={{ fontSize: 12, color: "var(--text3)" }}>→</span>
                          <span style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, background: "rgba(249,115,22,0.1)", borderRadius: 6, padding: "2px 8px" }}>
                            {log.toDepartment?.name}
                          </span>
                        </div>
                        {/* Pieces */}
                        <div style={{ display: "flex", gap: 12, marginTop: 5 }}>
                          <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 600 }}>
                            {log.piecesReceived} pcs received
                          </span>
                          {log.piecesRework > 0 && (
                            <span style={{ fontSize: 12, color: "var(--red)", fontWeight: 600 }}>
                              {log.piecesRework} rework
                            </span>
                          )}
                        </div>
                        {/* Logged by */}
                        <div style={{ marginTop: 4, fontSize: 11, color: "var(--text3)" }}>
                          by {log.loggedBy?.name || "unknown"}
                          {log.notes && <span> · "{log.notes}"</span>}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text3)", flexShrink: 0, textAlign: "right" }}>
                        <div>{timeAgo(log.occurredAt)}</div>
                        <div style={{ marginTop: 2 }}>
                          {new Date(log.occurredAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </Card>
            )}

            {/* ACTIVITY LOGS */}
            {logType === "activity" && (
              <Card style={{ padding: 0, overflow: "hidden" }}>
                {items.map((log: any, i: number) => {
                  const color = ACTION_COLORS[log.action] || "var(--text2)";
                  const icon = ACTION_ICONS[log.action] || "·";
                  return (
                    <div key={log.id} style={{
                      padding: "13px 16px",
                      borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none",
                      display: "flex", alignItems: "flex-start", gap: 12,
                    }}>
                      {/* Icon */}
                      <div style={{
                        width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                        background: `${color}18`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 14, color,
                      }}>{icon}</div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, color: "var(--text)", fontWeight: 500, lineHeight: 1.4 }}>
                          {log.description}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 3, display: "flex", gap: 8 }}>
                          <span>{log.user?.name || "System"}</span>
                          <span>·</span>
                          <span style={{ fontSize: 10, fontWeight: 600, color, background: `${color}15`, borderRadius: 4, padding: "1px 6px" }}>
                            {log.action.replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>

                      <div style={{ fontSize: 11, color: "var(--text3)", flexShrink: 0, textAlign: "right" }}>
                        <div>{timeAgo(log.createdAt)}</div>
                      </div>
                    </div>
                  );
                })}
              </Card>
            )}

            {/* Load more */}
            {hasMore && (
              <button
                onClick={() => fetchLogs(cursor)}
                disabled={loadingMore}
                style={{
                  width: "100%", background: "var(--surface)", border: "1px solid var(--border)",
                  color: "var(--text2)", borderRadius: 12, padding: "13px",
                  fontWeight: 600, fontSize: 14, cursor: "pointer",
                }}
              >
                {loadingMore ? "Loading..." : "Load More"}
              </button>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}