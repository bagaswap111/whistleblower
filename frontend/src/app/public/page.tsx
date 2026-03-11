"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Report, Category } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { MapPin, MessageCircle, ThumbsUp, Eye, Flame, AlertTriangle, Filter, RefreshCw } from "lucide-react";

export default function PublicHomePage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (selectedCat) params.category = selectedCat;
      const res = await api.get("/api/reports", { params });
      setReports(res.data.reports);
      setTotal(res.data.total);
    } catch { /* silent */ }
    setLoading(false);
  }, [page, selectedCat]);

  useEffect(() => {
    api.get("/api/categories").then(r => setCategories(r.data.categories)).catch(() => {});
    fetchReports();
  }, [fetchReports]);

  const statusLabels: Record<string, string> = {
    pending: "Menunggu", verified: "Terverifikasi",
    investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak"
  };

  return (
    <div>
      {/* Header */}
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "16px 20px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>Beranda</h1>
      </div>

      {/* Category Filter */}
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
        <button
          onClick={() => { setSelectedCat(""); setPage(1); }}
          style={{ padding: "6px 16px", borderRadius: 9999, border: "1px solid", borderColor: !selectedCat ? "var(--accent)" : "var(--border)", background: !selectedCat ? "rgba(29,155,240,0.15)" : "transparent", color: !selectedCat ? "var(--accent)" : "var(--text-secondary)", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.15s" }}
        >
          Semua
        </button>
        {categories.map(cat => (
          <button key={cat.slug}
            onClick={() => { setSelectedCat(cat.slug); setPage(1); }}
            style={{ padding: "6px 16px", borderRadius: 9999, border: "1px solid", borderColor: selectedCat === cat.slug ? cat.color : "var(--border)", background: selectedCat === cat.slug ? `${cat.color}22` : "transparent", color: selectedCat === cat.slug ? cat.color : "var(--text-secondary)", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.15s" }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Feed */}
      {loading ? (
        <div style={{ padding: 20 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 160, marginBottom: 12, borderRadius: 12 }} />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div style={{ padding: 60, textAlign: "center", color: "var(--text-muted)" }}>
          <AlertTriangle size={40} style={{ marginBottom: 16, opacity: 0.4 }} />
          <div style={{ fontSize: 16, fontWeight: 600 }}>Belum ada laporan</div>
        </div>
      ) : (
        <div>
          {reports.map((report, idx) => (
            <Link key={report.id} href={`/public/laporan/${report.id}`} style={{ textDecoration: "none" }}>
              <div className="card-hover fade-in" style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", cursor: "pointer", animationDelay: `${idx * 30}ms` }}>
                {/* Author & Time */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #1d9bf0, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "white", flexShrink: 0 }}>
                      {report.author_display_id ? report.author_display_id.slice(-2) : "??"}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
                        {report.author_display_id || "Anonim"}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {formatDistanceToNow(new Date(report.created_at), { addSuffix: true, locale: id })}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {report.category_name && (
                      <span style={{ padding: "3px 10px", borderRadius: 9999, fontSize: 11, fontWeight: 700, background: `${report.category_color}22`, color: report.category_color, border: `1px solid ${report.category_color}44` }}>
                        {report.category_name}
                      </span>
                    )}
                    <span className={`status-badge status-${report.status}`}>{statusLabels[report.status] || report.status}</span>
                  </div>
                </div>

                {/* Title */}
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)", marginBottom: 6, lineHeight: 1.4 }}>
                  {report.title}
                </h2>

                {/* Content preview */}
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 10, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {report.content}
                </p>

                {/* Location */}
                {(report.location_province || report.location_city) && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--text-muted)", fontSize: 13, marginBottom: 10 }}>
                    <MapPin size={13} />
                    <span>{[report.location_city, report.location_province].filter(Boolean).join(", ")}</span>
                  </div>
                )}

                {/* Stats */}
                <div style={{ display: "flex", alignItems: "center", gap: 20, color: "var(--text-muted)", fontSize: 13 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><ThumbsUp size={14} />{report.support_count || 0}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MessageCircle size={14} />{report.comment_count || 0}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Eye size={14} />{report.view_count}</span>
                </div>
              </div>
            </Link>
          ))}
          {/* Pagination */}
          {total > 20 && (
            <div style={{ padding: 20, display: "flex", justifyContent: "center", gap: 8 }}>
              {page > 1 && <button className="btn-outline" onClick={() => setPage(p => p-1)} style={{ padding: "8px 16px" }}>Sebelumnya</button>}
              <span style={{ padding: "8px 16px", color: "var(--text-muted)", fontSize: 14 }}>Halaman {page}</span>
              {page * 20 < total && <button className="btn-outline" onClick={() => setPage(p => p+1)} style={{ padding: "8px 16px" }}>Berikutnya</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
