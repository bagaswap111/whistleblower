"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { DashboardStats } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { FileText, Clock, CheckCircle, Search, AlertTriangle, TrendingUp, MapPin, Eye } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "status-pending" },
  verified: { label: "Terverifikasi", className: "status-verified" },
  investigating: { label: "Ditindaklanjuti", className: "status-investigating" },
  resolved: { label: "Selesai", className: "status-resolved" },
  rejected: { label: "Ditolak", className: "status-rejected" },
};

export default function GovDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/government/dashboard").then(r => { setStats(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ padding: 40, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <div style={{ width: 40, height: 40, border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#8b5cf6", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    </div>
  );

  const totalByStatus = stats?.byStatus.reduce((a, b) => a + Number(b.count), 0) || 1;
  const pendingCount = stats?.byStatus.find(s => s.status === "pending")?.count || 0;
  const resolvedCount = stats?.byStatus.find(s => s.status === "resolved")?.count || 0;
  const investigatingCount = stats?.byStatus.find(s => s.status === "investigating")?.count || 0;

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "white", marginBottom: 4 }}>Dashboard Aduan</h1>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Ringkasan dan statistik laporan masuk</p>
      </div>

      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
        {[
          { label: "Total Laporan", value: stats?.total || 0, icon: FileText, color: "#1d9bf0", bg: "rgba(29,155,240,0.1)" },
          { label: "Menunggu", value: Number(pendingCount), icon: Clock, color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
          { label: "Ditindaklanjuti", value: Number(investigatingCount), icon: Search, color: "#8b5cf6", bg: "rgba(139,92,246,0.1)" },
          { label: "Selesai", value: Number(resolvedCount), icon: CheckCircle, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "20px 24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={20} color={color} />
              </div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "white", lineHeight: 1 }}>{value.toLocaleString()}</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        {/* Status Distribution */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20 }}>Distribusi Status</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={stats?.byStatus.map(s => ({ name: statusConfig[s.status]?.label || s.status, value: Number(s.count) }))} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                {stats?.byStatus.map((entry, i) => <Cell key={i} fill={["#f59e0b","#22c55e","#1d9bf0","#8b5cf6","#ef4444"][i % 5]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* By Province */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20 }}>Top Provinsi</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stats?.byProvince.slice(0, 6).map(p => ({ name: p.location_province?.slice(0, 10), count: Number(p.count) }))}>
              <XAxis dataKey="name" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 13 }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent & Trending */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "white" }}>Laporan Terbaru</h3>
            <Link href="/government/laporan" style={{ fontSize: 12, color: "#8b5cf6", textDecoration: "none" }}>Lihat semua →</Link>
          </div>
          {stats?.recentReports.map((r, i) => (
            <Link key={r.id} href={`/government/laporan/${r.id}`} style={{ textDecoration: "none", display: "block" }}>
              <div style={{ padding: "10px 0", borderBottom: i < 4 ? "1px solid rgba(255,255,255,0.06)" : "none", cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.8)", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: id })}
                    </div>
                  </div>
                  <span className={`status-badge ${statusConfig[r.status]?.className}`}>{statusConfig[r.status]?.label}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <TrendingUp size={18} color="#8b5cf6" />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "white" }}>Trending</h3>
          </div>
          {stats?.trendingReports.map((r, i) => (
            <Link key={r.id} href={`/government/laporan/${r.id}`} style={{ textDecoration: "none", display: "block" }}>
              <div style={{ padding: "10px 0", borderBottom: i < 4 ? "1px solid rgba(255,255,255,0.06)" : "none", display: "flex", gap: 12, alignItems: "center", cursor: "pointer" }}>
                <span style={{ fontSize: 18, fontWeight: 900, color: "rgba(139,92,246,0.3)", minWidth: 24, textAlign: "center" }}>{i+1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.8)", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={10} />{r.view_count}</span>
                    {r.category_name && <span style={{ color: r.category_color }}>{r.category_name}</span>}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
