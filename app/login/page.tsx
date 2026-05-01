"use client";
import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Input, Btn, ErrorBanner } from "@/components/ui";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await signIn.email({ email, password });
      if (res.error) { setError(res.error.message || "Login failed"); return; }
      router.push("/");
    } catch (e: any) {
      setError(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100dvh",
      background: "var(--bg)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px 20px",
    }}>
      {/* Logo area */}
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <div style={{
          fontSize: 28,
          fontWeight: 800,
          color: "var(--accent)",
          letterSpacing: "-1px",
        }}>LYBYTEX</div>
        <div style={{ fontSize: 13, color: "var(--text3)", marginTop: 6, fontWeight: 500, letterSpacing: "1.5px", textTransform: "uppercase" }}>
          Production
        </div>
      </div>

      {/* Card */}
      <div style={{
        width: "100%",
        maxWidth: 360,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 20,
        padding: "28px 24px",
      }}>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@lybytex.com"
              required
              style={{ borderRadius: 10, padding: "13px 14px" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{ borderRadius: 10, padding: "13px 14px" }}
            />
          </div>

          {error && <ErrorBanner message={error} />}

          <Btn type="submit" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? "Signing in..." : "Sign In"}
          </Btn>
        </form>
      </div>
    </div>
  );
}
