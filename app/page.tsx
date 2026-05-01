"use client";
import { useSession } from "@/lib/auth-client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    if (!session) { router.push("/login"); return; }
    const role = (session.user as any).role;
    if (role === "admin") router.push("/admin");
    else if (role === "supervisor") router.push("/supervisor");
    else if (role === "stone_worker") router.push("/stone-worker");
    else router.push("/department");
  }, [session, isPending, router]);

  return <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>Loading...</div>;
}
