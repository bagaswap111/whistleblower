"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Report } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { TrendingUp, Flame, Eye, ThumbsUp, MessageCircle, MapPin, Trophy } from "lucide-react";

export default function TrendingPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/reports", { params: { limit: 30, page: 1 } })
      .then(r => {
        const sorted = [...r.data.reports].sort((a, b) =>
          ((Number(b.support_count) * 3) + (b.view_count / 10) + Number(b.comment_count)) -
          ((Number(a.support_count) * 3) + (a.view_count / 10) + Number(a.comment_count))
        );
        setReports(sorted);
      })
      .finally(() => setLoading(false));
  }, []);

  const statusLabels: Record<string, string> = {
    pending: "Menunggu", verified: "Terverifikasi",
    investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak"
  };

  const getScore = (r: Report) =>
    (Number(r.support_count) * 3) + (r.view_count / 10) + Number(r.comment_count);

  return (
    <div>
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <TrendingUp size={22} color="var(--accent)" />
          <h1 style={{ fontSize: 20, fontWeight: 800 }}>Trending</h1>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>Laporan paling banyak didukung dan dilihat</p>
      </div>

      {loading ? (
        <div style={{ padding: 20 }}>
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 100, marginBottom: 12, borderRadius: 12 }} />)}
        </div>
      ) : reports.map((report, idx) => (
        <Link key={report.id} href={`/public/laporan/${report.id}`} style={{ textDecoration: "none", display: "block" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 16, alignItems: "flex-start", transition: "background 0.15s" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>

            {/* Rank */}
            <div style={{ minWidth: 40, textAlign: "center", paddingTop: 4 }}>
              {idx < 3 ? (
                <Trophy size={22} color={["#FFD700","#C0C0C0","#CD7F32"][idx]} />
              ) : (
                <span style={{ fontSize: 20, fontWeight: 900, color: "var(--text-muted)" }}>{idx + 1}</span>
              )}
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                {report.category_name && (
                  <span style={{ padding: "2px 10px", borderRadius: 9999, fontSize: 11, fontWeight: 700, background: `${report.category_color}22`, color: report.category_color, border: `1px solid ${report.category_color}44` }}>
                    {report.category_name}
                  </span>
                )}
                <span className={`status-badge status-${report.status}`}>{statusLabels[report.status]}</span>
                <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                  <Flame size={11} color="#f97316" />
                  {Math.round(getScore(report)).toLocaleString()} skor
                </span>
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", marginBottom: 4, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {report.title}
              </h3>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 8, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
                {report.content}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12, color: "var(--text-muted)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><ThumbsUp size={12} />{report.support_count || 0}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={12} />{report.view_count}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MessageCircle size={12} />{report.comment_count || 0}</span>
                {report.location_province && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MapPin size={12} />{report.location_province}</span>}
                <span style={{ marginLeft: "auto" }}>{formatDistanceToNow(new Date(report.created_at), { addSuffix: true, locale: id })}</span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
