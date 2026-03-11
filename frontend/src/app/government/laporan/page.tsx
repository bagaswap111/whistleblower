"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Report } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { Search, Filter, MapPin, MessageCircle, ThumbsUp, Eye, ChevronDown, AlertTriangle, SortAsc } from "lucide-react";

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "status-pending" },
  verified: { label: "Terverifikasi", className: "status-verified" },
  investigating: { label: "Ditindaklanjuti", className: "status-investigating" },
  resolved: { label: "Selesai", className: "status-resolved" },
  rejected: { label: "Ditolak", className: "status-rejected" },
};

const priorityColors: Record<string, string> = { critical: "#ef4444", high: "#f97316", normal: "rgba(255,255,255,0.3)", low: "rgba(255,255,255,0.2)" };

export default function GovReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: "", category: "", province: "", priority: "", search: "" });

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 25 };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await api.get("/api/government/reports", { params });
      setReports(res.data.reports);
      setTotal(res.data.total);
    } catch {}
    setLoading(false);
  }, [page, filters]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const inputStyle = { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "white", padding: "8px 12px", fontSize: 13, outline: "none", appearance: "none" as const };

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: "white", marginBottom: 4 }}>Semua Laporan</h1>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>{total} laporan total</p>
      </div>

      {/* Filters */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto auto", gap: 10, marginBottom: 20 }}>
        <div style={{ position: "relative" }}>
          <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.3)" }} />
          <input style={{ ...inputStyle, paddingLeft: 32, width: "100%" }} placeholder="Cari laporan..." value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        {[
          { key: "status", opts: [["", "Semua Status"], ["pending", "Menunggu"], ["verified", "Terverifikasi"], ["investigating", "Ditindaklanjuti"], ["resolved", "Selesai"], ["rejected", "Ditolak"]] },
          { key: "priority", opts: [["", "Semua Prioritas"], ["critical", "Kritis"], ["high", "Tinggi"], ["normal", "Normal"], ["low", "Rendah"]] },
        ].map(({ key, opts }) => (
          <select key={key} style={inputStyle} value={(filters as any)[key]} onChange={e => setFilters(f => ({ ...f, [key]: e.target.value }))}>
            {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        <input style={inputStyle} placeholder="Provinsi" value={filters.province} onChange={e => setFilters(f => ({ ...f, province: e.target.value }))} />
      </div>

      {/* Table */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 100px 80px 100px 80px", padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          <div>LAPORAN</div>
          <div>KATEGORI</div>
          <div>LOKASI</div>
          <div>STATUS</div>
          <div>PRIORITAS</div>
          <div>STATS</div>
        </div>

        {loading ? (
          [...Array(8)].map((_, i) => (
            <div key={i} style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div style={{ height: 14, background: "rgba(255,255,255,0.05)", borderRadius: 4, marginBottom: 6, width: "60%" }} />
              <div style={{ height: 12, background: "rgba(255,255,255,0.03)", borderRadius: 4, width: "40%" }} />
            </div>
          ))
        ) : reports.length === 0 ? (
          <div style={{ padding: 60, textAlign: "center", color: "rgba(255,255,255,0.3)" }}>
            <AlertTriangle size={32} style={{ marginBottom: 12, opacity: 0.4 }} />
            <div>Tidak ada laporan ditemukan</div>
          </div>
        ) : reports.map((r, i) => (
          <Link key={r.id} href={`/government/laporan/${r.id}`} style={{ textDecoration: "none", display: "grid", gridTemplateColumns: "1fr 120px 100px 80px 100px 80px", padding: "14px 20px", borderBottom: i < reports.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none", cursor: "pointer", transition: "background 0.15s", alignItems: "center" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.03)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.85)", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                {r.author_display_id} · {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: id })}
                {r.contact_hint && <span style={{ color: "rgba(139,92,246,0.6)", marginLeft: 6 }}>📞 {r.contact_hint}</span>}
              </div>
            </div>
            <div><span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, background: r.category_color ? `${r.category_color}22` : "rgba(255,255,255,0.05)", color: r.category_color || "rgba(255,255,255,0.4)", fontWeight: 600 }}>{r.category_name || "—"}</span></div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", gap: 3 }}>
              {r.location_province ? <><MapPin size={10} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.location_province}</span></> : "—"}
            </div>
            <div><span className={`status-badge ${statusConfig[r.status]?.className}`}>{statusConfig[r.status]?.label}</span></div>
            <div style={{ fontSize: 11, fontWeight: 700, color: priorityColors[r.priority] || "rgba(255,255,255,0.3)", textTransform: "uppercase" }}>{r.priority}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={10} />{r.view_count}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MessageCircle size={10} />{r.comment_count || 0}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Pagination */}
      {total > 25 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
          {page > 1 && <button onClick={() => setPage(p => p-1)} style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "white", cursor: "pointer", fontSize: 13 }}>← Sebelumnya</button>}
          <span style={{ padding: "8px 16px", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>Halaman {page} dari {Math.ceil(total/25)}</span>
          {page * 25 < total && <button onClick={() => setPage(p => p+1)} style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "white", cursor: "pointer", fontSize: 13 }}>Berikutnya →</button>}
        </div>
      )}
    </div>
  );
}
