"use client";
import { useState } from "react";

export default function LangToggle() {
  const [isHindi, setIsHindi] = useState(false);

  function toggle() {
    if (typeof window === "undefined") return;
    const fn = (window as any).toggleLanguage;
    if (fn) {
      fn();
      setIsHindi(prev => !prev);
    }
  }

  return (
    <button
      onClick={toggle}
      style={{
        position: "fixed",
        top: 10,
        right: 90,
        zIndex: 9999,
        background: "var(--surface2)",
        border: `1px solid ${isHindi ? "var(--accent)" : "var(--border2)"}`,
        color: isHindi ? "var(--accent)" : "var(--text2)",
        fontSize: 12,
        fontWeight: 700,
        padding: "5px 10px",
        borderRadius: 8,
        cursor: "pointer",
        letterSpacing: "0.3px",
        transition: "color 0.15s, border-color 0.15s",
        minHeight: "auto",
      }}
    >
      {isHindi ? "EN" : "हि"}
    </button>
  );
}
