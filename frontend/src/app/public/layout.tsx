"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { Home, TrendingUp, Bell, User, Plus, Search, Shield, LogOut, FileText, Menu, X } from "lucide-react";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authType, logout, initFromStorage } = useAuthStore();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => { initFromStorage(); }, []);

  const handleLogout = () => {
    logout();
    router.push("/public");
  };

  const navItems = [
    { href: "/public", icon: Home, label: "Beranda" },
    { href: "/public/trending", icon: TrendingUp, label: "Trending" },
    { href: "/public/cari", icon: Search, label: "Cari" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", position: "relative" }}>
        {/* Left Sidebar */}
        <aside style={{ width: 280, position: "sticky", top: 0, height: "100vh", padding: "16px", display: "flex", flexDirection: "column", gap: 4 }} className="hidden-mobile">
          {/* Logo */}
          <div style={{ padding: "12px 16px", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #1d9bf0, #0ea5e9)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Shield size={20} color="white" />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)" }}>SuaraRakyat</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Platform Pelaporan Anonim</div>
              </div>
            </div>
          </div>

          <nav className="sidebar-nav" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
            {navItems.map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href} className={pathname === href ? "active" : ""}>
                <Icon size={22} />
                <span>{label}</span>
              </Link>
            ))}
            {user && authType === "user" && (
              <Link href="/public/profil" className={pathname === "/public/profil" ? "active" : ""}>
                <User size={22} />
                <span>Profil</span>
              </Link>
            )}
          </nav>

          {user && authType === "user" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Link href="/public/laporan/baru">
                <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                  <Plus size={18} />
                  Buat Laporan
                </button>
              </Link>
              <div className="card" style={{ padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{user.displayId}</div>
                  {user.contactHint && <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{user.contactHint}</div>}
                </div>
                <button onClick={handleLogout} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 4 }}>
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Link href="/public/masuk">
                <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>Masuk</button>
              </Link>
              <Link href="/public/daftar">
                <button className="btn-outline" style={{ width: "100%", justifyContent: "center" }}>Daftar Anonim</button>
              </Link>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, minWidth: 0, borderLeft: "1px solid var(--border)", borderRight: "1px solid var(--border)", minHeight: "100vh" }}>
          {children}
        </main>

        {/* Right Sidebar */}
        <aside style={{ width: 340, padding: "16px", display: "flex", flexDirection: "column", gap: 16 }} className="hidden-mobile">
          <div className="card" style={{ padding: 16, background: "linear-gradient(135deg, rgba(139,92,246,0.15), rgba(29,155,240,0.1))", borderColor: "rgba(139,92,246,0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Shield size={16} color="#8b5cf6" />
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>Keamanan & Anonimitas</span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
              Identitas Anda dilindungi sepenuhnya. Nomor pengguna bersifat anonim dan kontak hanya bisa diakses oleh pejabat terverifikasi untuk keperluan konfirmasi rahasia.
            </p>
          </div>
          <div className="card" style={{ padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Cara Melaporkan</div>
            {["Daftar dengan akun anonim", "Isi laporan dengan detail yang jelas", "Tambahkan lokasi dan kategori", "Pantau status laporan Anda"].map((step, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: "rgba(29,155,240,0.2)", color: "#1d9bf0", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{step}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <style>{`
        @media (max-width: 1024px) { .hidden-mobile { display: none !important; } }
      `}</style>
    </div>
  );
}
