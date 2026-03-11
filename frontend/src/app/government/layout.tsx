"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { LayoutDashboard, FileText, Map, Tags, Users, LogOut, Shield, ChevronRight, Bell } from "lucide-react";

export default function GovernmentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { official, authType, logout, initFromStorage } = useAuthStore();

  useEffect(() => {
    initFromStorage();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("authType");
      if (stored !== "government") router.push("/government/login");
    }
  }, [authType]);

  const navItems = [
    { href: "/government", icon: LayoutDashboard, label: "Dashboard", exact: true },
    { href: "/government/laporan", icon: FileText, label: "Semua Laporan" },
    { href: "/government/kluster", icon: Map, label: "Kluster & Peta" },
  { href: "/government/statistik", icon: Tags, label: "Statistik" },
  { href: "/government/pejabat", icon: Users, label: "Pejabat", adminOnly: true },
  
  ];

  const officialRole = official?.role || "analyst";

  const handleLogout = () => { logout(); router.push("/government/login"); };

  const isActive = (href: string, exact = false) => exact ? pathname === href : pathname.startsWith(href);

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "#0a0a0f" }}>
      {/* Gov Sidebar */}
      <aside style={{ width: 240, background: "#0f0f1a", borderRight: "1px solid rgba(139,92,246,0.2)", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" }}>
        {/* Header */}
        <div style={{ padding: "20px 16px", borderBottom: "1px solid rgba(139,92,246,0.15)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #8b5cf6, #6d28d9)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Shield size={18} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "white" }}>Portal Pejabat</div>
              <div style={{ fontSize: 10, color: "rgba(139,92,246,0.8)", textTransform: "uppercase", letterSpacing: "0.08em" }}>SISTEM ADUAN</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="gov-sidebar" style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
          {navItems.filter(item => !item.adminOnly || official?.role === 'admin').map(({ href, icon: Icon, label, exact }) => (
            <Link key={href} href={href} className={isActive(href, exact) ? "active" : ""} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 8, textDecoration: "none", fontSize: 14, fontWeight: 500, color: isActive(href, exact) ? "#8b5cf6" : "rgba(255,255,255,0.5)", background: isActive(href, exact) ? "rgba(139,92,246,0.15)" : "transparent", transition: "all 0.15s" }}>
              <Icon size={18} />
              {label}
              {isActive(href, exact) && <ChevronRight size={14} style={{ marginLeft: "auto" }} />}
            </Link>
          ))}
        </nav>

        {/* User info */}
        <div style={{ padding: "16px", borderTop: "1px solid rgba(139,92,246,0.15)" }}>
          {official && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "white" }}>{official.fullName}</div>
              <div style={{ fontSize: 11, color: "rgba(139,92,246,0.8)" }}>{official.agency}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.05em", marginTop: 2 }}>{official.role}</div>
            </div>
          )}
          <button onClick={handleLogout} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, color: "#ef4444", padding: "8px 12px", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.15s" }}>
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, overflow: "auto" }}>
        {children}
      </main>
    </div>
  );
}
