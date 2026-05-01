import React from "react";

// Card
export function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 16,
      padding: 16,
      ...style,
    }}>
      {children}
    </div>
  );
}

// Label + field wrapper
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

// Styled input
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        background: "var(--surface2)",
        border: "1px solid var(--border2)",
        borderRadius: 10,
        padding: "12px 14px",
        color: "var(--text)",
        fontSize: 16,
        width: "100%",
        outline: "none",
        ...props.style,
      }}
    />
  );
}

// Styled select
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }) {
  return (
    <div style={{ position: "relative" }}>
      <select
        {...props}
        style={{
          background: "var(--surface2)",
          border: "1px solid var(--border2)",
          borderRadius: 10,
          padding: "12px 36px 12px 14px",
          color: props.value === "" ? "var(--text3)" : "var(--text)",
          fontSize: 16,
          width: "100%",
          outline: "none",
          appearance: "none",
          WebkitAppearance: "none",
          ...props.style,
        }}
      >
        {props.children}
      </select>
      <span style={{
        position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
        color: "var(--text2)", pointerEvents: "none", fontSize: 12,
      }}>▾</span>
    </div>
  );
}

// Primary button
export function Btn({
  children, variant = "primary", fullWidth = true, disabled, onClick, type = "button", style,
}: {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "danger";
  fullWidth?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  style?: React.CSSProperties;
}) {
  const bg = variant === "primary" ? "var(--accent)" : variant === "danger" ? "#3a1212" : "var(--surface2)";
  const color = variant === "primary" ? "#fff" : variant === "danger" ? "var(--red)" : "var(--text2)";
  const border = variant === "ghost" ? "1px solid var(--border2)" : variant === "danger" ? "1px solid #5a1a1a" : "none";
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{
        background: disabled ? "var(--surface2)" : bg,
        color: disabled ? "var(--text3)" : color,
        border,
        borderRadius: 12,
        padding: "14px 20px",
        fontFamily: "'DM Sans', sans-serif",
        fontSize: 15,
        fontWeight: 600,
        width: fullWidth ? "100%" : "auto",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "opacity 0.15s",
        minHeight: 48,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// Stat card
export function StatCard({ label, value, color = "var(--accent)" }: { label: string; value: string | number; color?: string }) {
  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: 14, padding: "14px 16px",
    }}>
      <div style={{ fontSize: 26, fontWeight: 700, color, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4, fontWeight: 500 }}>{label}</div>
    </div>
  );
}

// Section heading
export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 10 }}>
      {children}
    </div>
  );
}

// Toast/success banner
export function Toast({ message }: { message: string }) {
  return (
    <div style={{
      background: "#0d2a1a", border: "1px solid #1a4a2e",
      color: "var(--green)", borderRadius: 12, padding: "12px 16px",
      fontSize: 14, fontWeight: 500, display: "flex", alignItems: "center", gap: 8,
    }}>
      <span>✓</span> {message}
    </div>
  );
}

// Error banner
export function ErrorBanner({ message }: { message: string }) {
  return (
    <div style={{
      background: "#2a0d0d", border: "1px solid #4a1a1a",
      color: "var(--red)", borderRadius: 12, padding: "12px 16px",
      fontSize: 14, fontWeight: 500,
    }}>
      {message}
    </div>
  );
}

// Badge
export function Badge({ label, color = "orange" }: { label: string; color?: "orange" | "green" | "blue" | "gray" }) {
  const map = {
    orange: { bg: "rgba(249,115,22,0.15)", color: "var(--accent)" },
    green: { bg: "rgba(34,197,94,0.12)", color: "var(--green)" },
    blue: { bg: "rgba(96,165,250,0.12)", color: "var(--blue)" },
    gray: { bg: "var(--surface2)", color: "var(--text2)" },
  };
  return (
    <span style={{
      background: map[color].bg, color: map[color].color,
      borderRadius: 20, padding: "3px 10px",
      fontSize: 11, fontWeight: 700, letterSpacing: "0.3px",
    }}>
      {label}
    </span>
  );
}
