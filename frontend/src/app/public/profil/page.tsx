"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Report } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { User, FileText, Eye, ThumbsUp, MessageCircle, LogOut, Shield, Copy, CheckCircle } from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { user, token, logout, initFromStorage } = useAuthStore();
  const [myReports, setMyReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    initFromStorage();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("authType");
    if (!stored || stored !== "user") { router.push("/public/masuk"); return; }
    api.get("/api/reports", { params: { limit: 50 } })
      .then(r => {
        const mine = r.data.reports.filter((rp: Report) => rp.author_display_id === user?.displayId);
        setMyReports(mine);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleLogout = () => { logout(); router.push("/public"); };

  const copyId = () => {
    if (user?.displayId) {
      navigator.clipboard.writeText(user.displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const statusLabels: Record<string, string> = { pending: "Menunggu", verified: "Terverifikasi", investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak" };

  const totalViews = myReports.reduce((a, r) => a + r.view_count, 0);
  const totalSupport = myReports.reduce((a, r) => a + Number(r.support_count || 0), 0);

  return (
    <div>
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "16px 20px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>Profil</h1>
      </div>

      {/* Profile header */}
      <div style={{ padding: "24px 20px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg, #1d9bf0, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 900, color: "white", flexShrink: 0 }}>
            {user?.displayId?.slice(-2) || "??"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>{user?.displayId}</div>
            {user?.contactHint && (
              <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Shield size={12} color="#8b5cf6" /> Kontak: {user.contactHint} (terenkripsi)
              </div>
            )}
            <button onClick={copyId} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 9999, border: "1px solid var(--border)", background: "transparent", color: "var(--text-secondary)", cursor: "pointer", fontSize: 12, transition: "all 0.15s" }}>
              {copied ? <><CheckCircle size={12} color="#22c55e" /> Tersalin!</> : <><Copy size={12} /> Salin ID</>}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {[
            { label: "Laporan", value: myReports.length, icon: FileText, color: "#1d9bf0" },
            { label: "Total Dilihat", value: totalViews, icon: Eye, color: "#22c55e" },
            { label: "Dukungan", value: totalSupport, icon: ThumbsUp, color: "#f59e0b" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card" style={{ padding: "14px", textAlign: "center" }}>
              <Icon size={18} color={color} style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 20, fontWeight: 800 }}>{value}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 10 }}>
        <Link href="/public/laporan/baru" style={{ flex: 1 }}>
          <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
            <FileText size={16} /> Buat Laporan Baru
          </button>
        </Link>
        <button onClick={handleLogout} className="btn-outline" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <LogOut size={16} /> Keluar
        </button>
      </div>

      {/* My reports */}
      <div>
        <div style={{ padding: "16px 20px", fontSize: 16, fontWeight: 700, borderBottom: "1px solid var(--border)" }}>
          Laporan Saya ({myReports.length})
        </div>
        {loading ? (
          <div style={{ padding: 20 }}>{[...Array(3)].map((_, i) => <div key={i} className="skeleton" style={{ height: 80, marginBottom: 10, borderRadius: 10 }} />)}</div>
        ) : myReports.length === 0 ? (
          <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
            <FileText size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p>Belum ada laporan</p>
            <Link href="/public/laporan/baru">
              <button className="btn-primary" style={{ marginTop: 12 }}>Buat Laporan Pertama</button>
            </Link>
          </div>
        ) : myReports.map(report => (
          <Link key={report.id} href={`/public/laporan/${report.id}`} style={{ textDecoration: "none", display: "block" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span className={`status-badge status-${report.status}`}>{statusLabels[report.status]}</span>
                {report.category_name && <span style={{ fontSize: 11, color: report.category_color, fontWeight: 600 }}>{report.category_name}</span>}
                <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-muted)" }}>{formatDistanceToNow(new Date(report.created_at), { addSuffix: true, locale: id })}</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, color: "var(--text-primary)" }}>{report.title}</div>
              <div style={{ display: "flex", gap: 14, fontSize: 12, color: "var(--text-muted)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={11} />{report.view_count}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><ThumbsUp size={11} />{report.support_count || 0}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MessageCircle size={11} />{report.comment_count || 0}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
