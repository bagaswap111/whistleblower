"use client";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { DashboardStats } from "@/types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from "recharts";
import { TrendingUp, FileText, MapPin, Tag, Award, Clock } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", verified: "#22c55e",
  investigating: "#1d9bf0", resolved: "#8b5cf6", rejected: "#ef4444"
};
const STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu", verified: "Terverifikasi",
  investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak"
};

export default function GovStatsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/government/dashboard")
      .then(r => { setStats(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ padding: 40, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <div style={{ width: 40, height: 40, border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#8b5cf6", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    </div>
  );

  const totalReports = stats?.total || 0;
  const resolvedCount = Number(stats?.byStatus.find(s => s.status === "resolved")?.count || 0);
  const resolutionRate = totalReports > 0 ? ((resolvedCount / totalReports) * 100).toFixed(1) : "0";
  const pendingCount = Number(stats?.byStatus.find(s => s.status === "pending")?.count || 0);
  const investigatingCount = Number(stats?.byStatus.find(s => s.status === "investigating")?.count || 0);
  const activeCount = pendingCount + investigatingCount;

  const categoryData = (stats?.byCategory || []).map(c => ({
    name: c.name,
    count: Number(c.count),
    color: c.color,
    percentage: totalReports > 0 ? ((Number(c.count) / totalReports) * 100).toFixed(1) : "0"
  }));

  const provinceData = (stats?.byProvince || []).slice(0, 10).map(p => ({
    name: p.location_province?.length > 12 ? p.location_province.slice(0, 12) + ".." : p.location_province,
    fullName: p.location_province,
    count: Number(p.count)
  }));

  const statusPieData = (stats?.byStatus || []).map(s => ({
    name: STATUS_LABELS[s.status] || s.status,
    value: Number(s.count),
    color: STATUS_COLORS[s.status] || "#6b7280"
  }));

  const cardStyle = { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 };
  const labelStyle = { fill: "rgba(255,255,255,0.4)", fontSize: 11 };
  const tooltipStyle = { contentStyle: { background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 13 } };

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "white", marginBottom: 4 }}>Statistik Lengkap</h1>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Analisis mendalam data aduan whistleblower</p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
        {[
          { label: "Total Laporan", value: totalReports, sub: "Semua waktu", icon: FileText, color: "#1d9bf0", bg: "rgba(29,155,240,0.1)" },
          { label: "Tingkat Resolusi", value: resolutionRate + "%", sub: `${resolvedCount} diselesaikan`, icon: Award, color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
          { label: "Aktif Ditangani", value: activeCount, sub: `${investigatingCount} diinvestigasi`, icon: TrendingUp, color: "#8b5cf6", bg: "rgba(139,92,246,0.1)" },
          { label: "Menunggu Tindakan", value: pendingCount, sub: "Perlu ditinjau", icon: Clock, color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
        ].map(({ label, value, sub, icon: Icon, color, bg }) => (
          <div key={label} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 900, color: "white", lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>{label}</div>
              <div style={{ fontSize: 11, color, marginTop: 2 }}>{sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Status + Category charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* Status Pie */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#8b5cf6" }} /> Status Laporan
          </h3>
          <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                  {statusPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
              {statusPieData.map(s => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", flex: 1 }}>{s.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "white" }}>{s.value}</span>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                    {totalReports > 0 ? ((s.value / totalReports) * 100).toFixed(0) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Category bar */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
            <Tag size={16} color="#8b5cf6" /> Kategori Terbanyak
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={categoryData} layout="vertical" margin={{ left: 0, right: 20 }}>
              <XAxis type="number" tick={labelStyle} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ ...labelStyle, fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {categoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Province chart */}
      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
          <MapPin size={16} color="#8b5cf6" /> Laporan per Provinsi (Top 10)
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={provinceData}>
            <XAxis dataKey="name" tick={labelStyle} axisLine={false} tickLine={false} />
            <YAxis tick={labelStyle} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} formatter={(val, _name, props) => [val, props.payload?.fullName || "Laporan"]} />
            <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category detail table */}
      <div style={cardStyle}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 16 }}>Detail per Kategori</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 80px 80px", gap: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", padding: "8px 0", textTransform: "uppercase" as const, letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>Kategori</div>
          {["Jumlah","Proporsi","Tren"].map(h => (
            <div key={h} style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", padding: "8px 8px", textTransform: "uppercase" as const, letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)", textAlign: "right" as const }}>{h}</div>
          ))}
          {categoryData.map((cat, i) => (
            <>
              <div key={cat.name + "n"} style={{ padding: "12px 0", borderBottom: i < categoryData.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none", display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: cat.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>{cat.name}</span>
              </div>
              <div key={cat.name + "c"} style={{ padding: "12px 8px", borderBottom: i < categoryData.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none", fontSize: 14, fontWeight: 700, color: "white", textAlign: "right" as const }}>{cat.count}</div>
              <div key={cat.name + "p"} style={{ padding: "12px 8px", borderBottom: i < categoryData.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none", fontSize: 13, color: cat.color, textAlign: "right" as const }}>{cat.percentage}%</div>
              <div key={cat.name + "bar"} style={{ padding: "12px 8px", borderBottom: i < categoryData.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                <div style={{ width: 60, height: 6, background: "rgba(255,255,255,0.05)", borderRadius: 9999, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${cat.percentage}%`, background: cat.color, borderRadius: 9999, transition: "width 0.8s ease" }} />
                </div>
              </div>
            </>
          ))}
        </div>
      </div>
    </div>
  );
}
