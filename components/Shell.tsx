"use client";
import { signOut } from "@/lib/auth-client";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

interface Props {
  userName?: string;
  role?: string;
  children: React.ReactNode;
  title?: string;
}

const adminTabs = [
  { href: "/admin",           label: "Home",     icon: "▦" },
  { href: "/admin/batches",   label: "Batches",  icon: "⊞" },
  { href: "/admin/tasks",     label: "Tasks",    icon: "✓" },
  { href: "/admin/employees", label: "People",   icon: "◉" },
  { href: "/admin/settings",  label: "Settings", icon: "⚙" },
];

const supervisorTabs = [
  { href: "/supervisor",            label: "Dashboard", icon: "▦" },
  { href: "/supervisor/batches",    label: "Batches",   icon: "⊞" },
  { href: "/supervisor/workers",    label: "Workers",   icon: "◉" },
  { href: "/supervisor/attendance", label: "History",   icon: "✓" },
];

export default function Shell({ userName, role, children, title }: Props) {
  const router   = useRouter();
  const pathname = usePathname();

  async function handleSignOut() {
    await signOut();
    router.push("/login");
  }

  const tabs = role === "admin"      ? adminTabs
             : role === "supervisor" ? supervisorTabs
             : null;

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "var(--bg)" }}>

      {/* ── Top bar ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "var(--surface)", borderBottom: "1px solid var(--border)",
        padding: "0 16px", height: 52, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 800, fontSize: 14, color: "var(--accent)", letterSpacing: "1px" }}>
            LYBYTEX
          </span>
          {title && (
            <>
              <span style={{ color: "var(--border2)", fontSize: 12 }}>/</span>
              <span style={{ fontSize: 13, color: "var(--text2)", fontWeight: 500 }}>{title}</span>
            </>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {userName && (
            <span style={{ fontSize: 12, color: "var(--text3)" }}>{userName}</span>
          )}
          <button
            onClick={handleSignOut}
            style={{
              background: "var(--surface2)", border: "1px solid var(--border2)",
              color: "var(--text2)", fontSize: 12, fontWeight: 500,
              padding: "5px 12px", borderRadius: 8, cursor: "pointer", minHeight: "auto",
            }}
          >
            Out
          </button>
        </div>
      </header>

      {/* ── Page content ── */}
      <main style={{ flex: 1, overflowY: "auto", paddingBottom: tabs ? 72 : 24 }}>
        {children}
      </main>

      {/* ── Bottom tab bar ── */}
      {tabs && (
        <nav style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50,
          background: "var(--surface)", borderTop: "1px solid var(--border)",
          display: "grid", gridTemplateColumns: `repeat(${tabs.length}, 1fr)`,
          paddingBottom: "env(safe-area-inset-bottom)", height: 60,
        }}>
          {tabs.map(tab => {
            const active =
              pathname === tab.href ||
              (tab.href !== "/admin" && tab.href !== "/supervisor" && pathname.startsWith(tab.href));
            return (
              <Link
                key={tab.href}
                href={tab.href}
                style={{
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  gap: 3, textDecoration: "none",
                  color: active ? "var(--accent)" : "var(--text3)",
                  transition: "color 0.15s",
                }}
              >
                <span style={{ fontSize: 16 }}>{tab.icon}</span>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.3px" }}>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
