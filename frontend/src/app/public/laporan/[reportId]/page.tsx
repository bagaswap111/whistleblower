"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { Report, Comment } from "@/types";
import { useAuthStore } from "@/store/auth";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { ArrowLeft, MapPin, ThumbsUp, AlertOctagon, HelpCircle, MessageCircle, Eye, Send, Shield, Clock, Image as ImageIcon } from "lucide-react";
import { ImageGallery } from "@/components/ui/ImageUploader";

export default function ReportDetailPage() {
  const { reportId } = useParams();
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [report, setReport] = useState<Report | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reactions, setReactions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [media, setMedia] = useState<{ id: string; file_url: string; file_type: string }[]>([]);

  useEffect(() => {
    api.get(`/api/upload/report/${reportId}`).then(r => setMedia(r.data.media)).catch(() => {});
    api.get(`/api/reports/${reportId}`).then(r => {
      setReport(r.data.report);
      setComments(r.data.comments);
      const rxMap: Record<string, number> = {};
      r.data.reactions.forEach((rx: { type: string; count: string }) => { rxMap[rx.type] = Number(rx.count); });
      setReactions(rxMap);
    }).finally(() => setLoading(false));
  }, [reportId]);

  const handleReaction = async (type: string) => {
    if (!token) { router.push("/public/masuk"); return; }
    await api.post(`/api/reports/${reportId}/reactions`, { type });
    const r = await api.get(`/api/reports/${reportId}`);
    const rxMap: Record<string, number> = {};
    r.data.reactions.forEach((rx: { type: string; count: string }) => { rxMap[rx.type] = Number(rx.count); });
    setReactions(rxMap);
  };

  const handleComment = async () => {
    if (!comment.trim() || !token) return;
    setSubmitting(true);
    await api.post(`/api/reports/${reportId}/comments`, { content: comment });
    const r = await api.get(`/api/reports/${reportId}`);
    setComments(r.data.comments);
    setComment("");
    setSubmitting(false);
  };

  const statusLabels: Record<string, string> = {
    pending: "Menunggu Verifikasi", verified: "Terverifikasi",
    investigating: "Sedang Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak"
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><div className="spinner" style={{ width: 32, height: 32, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", margin: "0 auto" }} /></div>;
  if (!report) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>Laporan tidak ditemukan</div>;

  return (
    <div>
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "12px 20px", display: "flex", alignItems: "center", gap: 16 }}>
        <button onClick={() => router.back()} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-primary)", padding: 6, borderRadius: "50%", display: "flex" }}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Laporan</div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
            <Eye size={11} />{report.view_count} dilihat
          </div>
        </div>
      </div>

      <div style={{ padding: "20px" }}>
        {/* Author */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, #1d9bf0, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "white" }}>
            {report.author_display_id?.slice(-2) || "??"}
          </div>
          <div>
            <div style={{ fontWeight: 700 }}>{report.author_display_id || "Anonim"}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
              <Clock size={12} />
              {formatDistanceToNow(new Date(report.created_at), { addSuffix: true, locale: id })}
            </div>
          </div>
        </div>

        {/* Title */}
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12, lineHeight: 1.3 }}>{report.title}</h1>

        {/* Badges */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          {report.category_name && (
            <span style={{ padding: "4px 12px", borderRadius: 9999, fontSize: 12, fontWeight: 700, background: `${report.category_color}22`, color: report.category_color, border: `1px solid ${report.category_color}44` }}>
              {report.category_name}
            </span>
          )}
          <span className={`status-badge status-${report.status}`}>{statusLabels[report.status]}</span>
        </div>

        {/* Content */}
        <div style={{ fontSize: 16, lineHeight: 1.7, color: "var(--text-primary)", whiteSpace: "pre-wrap", marginBottom: 16 }}>{report.content}</div>

        {/* Location */}
        {(report.location_province || report.location_city) && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: 14, padding: "10px 14px", background: "var(--bg-secondary)", borderRadius: 8, marginBottom: 16 }}>
            <MapPin size={15} />
            <span>{[report.location_detail, report.location_city, report.location_province].filter(Boolean).join(", ")}</span>
          </div>
        )}

        {/* Media Gallery */}
        {media.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
              <ImageIcon size={14} /> Foto Bukti ({media.length})
            </div>
            <ImageGallery media={media} />
          </div>
        )}

        {/* Reactions */}
        <div style={{ display: "flex", gap: 12, padding: "16px 0", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", marginBottom: 20 }}>
          {[
            { type: "support", icon: ThumbsUp, label: "Dukung", color: "#1d9bf0" },
            { type: "important", icon: AlertOctagon, label: "Penting", color: "#ef4444" },
            { type: "doubt", icon: HelpCircle, label: "Ragukan", color: "#f59e0b" }
          ].map(({ type, icon: Icon, label, color }) => (
            <button key={type} onClick={() => handleReaction(type)}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9999, border: `1px solid var(--border)`, background: "transparent", color: "var(--text-secondary)", cursor: "pointer", fontSize: 14, transition: "all 0.15s", fontWeight: 500 }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = color; (e.currentTarget as HTMLButtonElement).style.color = color; (e.currentTarget as HTMLButtonElement).style.background = color + "15"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-secondary)"; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >
              <Icon size={16} />
              <span>{reactions[type] || 0}</span>
              <span style={{ fontSize: 12 }}>{label}</span>
            </button>
          ))}
        </div>

        {/* Comments */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 6 }}>
            <MessageCircle size={18} /> {comments.length} Komentar
          </h3>

          {user && (
            <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #22c55e, #16a34a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "white", flexShrink: 0, marginTop: 2 }}>
                {user.displayId.slice(-2)}
              </div>
              <div style={{ flex: 1 }}>
                <textarea
                  className="textarea-field"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Tulis komentar Anda..."
                  style={{ minHeight: 80, marginBottom: 8 }}
                />
                <button className="btn-primary" onClick={handleComment} disabled={submitting || !comment.trim()} style={{ padding: "8px 20px", opacity: submitting || !comment.trim() ? 0.6 : 1 }}>
                  <Send size={14} /> Kirim
                </button>
              </div>
            </div>
          )}

          {comments.map(c => (
            <div key={c.id} style={{ display: "flex", gap: 10, padding: "16px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: c.is_government ? "linear-gradient(135deg, #8b5cf6, #6d28d9)" : "linear-gradient(135deg, #1d9bf0, #0ea5e9)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "white", flexShrink: 0 }}>
                {c.is_government ? <Shield size={14} /> : (c.author_display_id?.slice(-2) || "?")}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>
                    {c.is_government ? `${c.gov_name} · ${c.gov_agency}` : (c.author_display_id || "Anonim")}
                  </span>
                  {c.is_government && <span style={{ background: "rgba(139,92,246,0.2)", color: "#8b5cf6", fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 9999 }}>PEJABAT</span>}
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: id })}
                  </span>
                </div>
                <p style={{ fontSize: 14, color: "var(--text-primary)", lineHeight: 1.5 }}>{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
