"use client";
import { useState, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Report, Category } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { Search, MapPin, Eye, ThumbsUp, MessageCircle, X, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";

const PROVINCES = ["Aceh","Sumatera Utara","Sumatera Barat","Riau","Kepulauan Riau","Jambi","Sumatera Selatan","Bengkulu","Lampung","DKI Jakarta","Jawa Barat","Banten","Jawa Tengah","DI Yogyakarta","Jawa Timur","Bali","Nusa Tenggara Barat","Nusa Tenggara Timur","Kalimantan Barat","Kalimantan Tengah","Kalimantan Selatan","Kalimantan Timur","Sulawesi Utara","Sulawesi Tengah","Sulawesi Selatan","Sulawesi Tenggara","Maluku","Papua","Papua Barat"];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    api.get("/api/categories").then(r => setCategories(r.data.categories)).catch(() => {});
  }, []);

  const handleSearch = useCallback(async () => {
    setLoading(true); setSearched(true);
    try {
      const params: Record<string, string> = {};
      if (query) params.search = query;
      if (province) params.province = province;
      if (category) params.category = category;
      const res = await api.get("/api/reports", { params: { ...params, limit: 30 } });
      setResults(res.data.reports);
      setTotal(res.data.total);
    } catch {}
    setLoading(false);
  }, [query, province, category]);

  const statusLabels: Record<string, string> = { pending: "Menunggu", verified: "Terverifikasi", investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak" };

  const clear = () => { setQuery(""); setProvince(""); setCategory(""); setResults([]); setSearched(false); };

  return (
    <div>
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "16px 20px" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 12 }}>Cari Laporan</h1>
        
        {/* Search bar */}
        <div style={{ position: "relative", marginBottom: 10 }}>
          <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            className="input-field"
            style={{ paddingLeft: 42, paddingRight: query ? 42 : 14, borderRadius: 9999 }}
            placeholder="Cari laporan, topik, atau lokasi..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSearch()}
          />
          {query && (
            <button onClick={() => setQuery("")} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setShowFilters(f => !f)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 9999, border: "1px solid var(--border)", background: showFilters ? "rgba(29,155,240,0.15)" : "transparent", color: showFilters ? "var(--accent)" : "var(--text-muted)", cursor: "pointer", fontSize: 13 }}>
            <SlidersHorizontal size={14} /> Filter
          </button>
          <button onClick={handleSearch} className="btn-primary" style={{ padding: "6px 20px", borderRadius: 9999 }}>Cari</button>
          {searched && <button onClick={clear} style={{ padding: "6px 14px", borderRadius: 9999, border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)", cursor: "pointer", fontSize: 13 }}>Reset</button>}
        </div>

        {/* Filters */}
        {showFilters && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
            <select className="input-field" value={province} onChange={e => setProvince(e.target.value)} style={{ fontSize: 13 }}>
              <option value="">Semua Provinsi</option>
              {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="input-field" value={category} onChange={e => setCategory(e.target.value)} style={{ fontSize: 13 }}>
              <option value="">Semua Kategori</option>
              {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Results */}
      {!searched ? (
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          <Search size={48} style={{ color: "var(--text-muted)", opacity: 0.3, marginBottom: 16 }} />
          <p style={{ color: "var(--text-muted)", fontSize: 16 }}>Ketik kata kunci untuk mencari laporan</p>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 6 }}>Cari berdasarkan judul, isi, atau lokasi kejadian</p>
        </div>
      ) : loading ? (
        <div style={{ padding: 20 }}>
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 100, marginBottom: 12, borderRadius: 12 }} />)}
        </div>
      ) : results.length === 0 ? (
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          <p style={{ color: "var(--text-muted)", fontSize: 16 }}>Tidak ada laporan ditemukan</p>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 6 }}>Coba kata kunci atau filter yang berbeda</p>
        </div>
      ) : (
        <div>
          <div style={{ padding: "10px 20px", fontSize: 13, color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
            Ditemukan <strong style={{ color: "var(--text-primary)" }}>{total}</strong> laporan
          </div>
          {results.map(report => (
            <Link key={report.id} href={`/public/laporan/${report.id}`} style={{ textDecoration: "none", display: "block" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  {report.category_name && <span style={{ padding: "2px 10px", borderRadius: 9999, fontSize: 11, fontWeight: 700, background: `${report.category_color}22`, color: report.category_color }}>{report.category_name}</span>}
                  <span className={`status-badge status-${report.status}`}>{statusLabels[report.status]}</span>
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-muted)" }}>{formatDistanceToNow(new Date(report.created_at), { addSuffix: true, locale: id })}</span>
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4, color: "var(--text-primary)" }}>{report.title}</h3>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>{report.content}</p>
                <div style={{ display: "flex", gap: 14, fontSize: 12, color: "var(--text-muted)" }}>
                  {report.location_province && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MapPin size={11} />{report.location_province}</span>}
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}><ThumbsUp size={11} />{report.support_count || 0}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={11} />{report.view_count}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MessageCircle size={11} />{report.comment_count || 0}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
