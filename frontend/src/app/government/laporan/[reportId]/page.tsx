"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { Report, Comment } from "@/types";
import { formatDistanceToNow, format } from "date-fns";
import { id } from "date-fns/locale";
import { ArrowLeft, MapPin, Eye, MessageCircle, ThumbsUp, AlertOctagon, Shield, Lock, Unlock, Send, ChevronDown, Phone, Mail, User, ImagePlus, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { ImageGallery } from "@/components/ui/ImageUploader";

const statusOptions = [
  { value: "pending", label: "Menunggu", color: "#f59e0b" },
  { value: "verified", label: "Terverifikasi", color: "#22c55e" },
  { value: "investigating", label: "Ditindaklanjuti", color: "#1d9bf0" },
  { value: "resolved", label: "Selesai", color: "#8b5cf6" },
  { value: "rejected", label: "Ditolak", color: "#ef4444" },
];
const priorityOptions = [
  { value: "low", label: "Rendah" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "Tinggi" },
  { value: "critical", label: "Kritis" },
];

export default function GovReportDetailPage() {
  const { reportId } = useParams();
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reactions, setReactions] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState<{ contact: string | null; hint: string; displayId: string } | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [newPriority, setNewPriority] = useState("");
  const [note, setNote] = useState("");
  const [comment, setComment] = useState("");
  const [commentPublic, setCommentPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [media, setMedia] = useState<{ id: string; file_url: string; file_type: string }[]>([]);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const govInputRef = typeof window !== "undefined" ? { current: null } as React.RefObject<HTMLInputElement> : { current: null } as any;

  const loadData = async () => {
    try {
      const [rRes, nRes, mRes] = await Promise.all([
        api.get(`/api/reports/${reportId}`),
        api.get(`/api/government/reports/${reportId}/notes`),
        api.get(`/api/upload/report/${reportId}`)
      ]);
      setReport(rRes.data.report);
      setComments(rRes.data.comments);
      setNotes(nRes.data.notes);
      setMedia(mRes.data.media);
      const rxMap: Record<string, number> = {};
      rRes.data.reactions.forEach((rx: any) => { rxMap[rx.type] = Number(rx.count); });
      setReactions(rxMap);
      setNewStatus(rRes.data.report.status);
      setNewPriority(rRes.data.report.priority);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [reportId]);

  const handleRevealContact = async () => {
    setContactLoading(true);
    try {
      const res = await api.get(`/api/government/reports/${reportId}/contact`);
      setContact(res.data);
      setShowContact(true);
    } catch (err: any) {
      setMsg(err.response?.data?.error || "Kontak tidak tersedia");
    }
    setContactLoading(false);
  };

  const handleUpdateStatus = async () => {
    setSaving(true);
    try {
      await api.patch(`/api/government/reports/${reportId}/status`, { status: newStatus, priority: newPriority, note: note || undefined });
      setNote("");
      setMsg("Status berhasil diperbarui");
      loadData();
    } catch { setMsg("Gagal memperbarui"); }
    setSaving(false);
    setTimeout(() => setMsg(""), 3000);
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    setSaving(true);
    try {
      await api.post(`/api/government/reports/${reportId}/comments`, { content: comment, isPublic: commentPublic });
      setComment("");
      setMsg("Komentar ditambahkan");
      loadData();
    } catch {}
    setSaving(false);
    setTimeout(() => setMsg(""), 3000);
  };

  const inputStyle = { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "white", padding: "10px 14px", fontSize: 13, outline: "none", width: "100%", appearance: "none" as const };
  const statusCfg: Record<string, string> = { pending: "status-pending", verified: "status-verified", investigating: "status-investigating", resolved: "status-resolved", rejected: "status-rejected" };
  const statusLbl: Record<string, string> = { pending: "Menunggu", verified: "Terverifikasi", investigating: "Ditindaklanjuti", resolved: "Selesai", rejected: "Ditolak" };


  const handleGovUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files).filter(f => f.type.startsWith("image/") && f.size <= 5 * 1024 * 1024);
    setUploadFiles(arr);
    setUploadPreviews(arr.map(f => URL.createObjectURL(f)));
  };

  const submitGovUpload = async () => {
    if (uploadFiles.length === 0) return;
    setUploading(true);
    const formData = new FormData();
    uploadFiles.forEach(f => formData.append("images", f));
    try {
      await api.post(`/api/upload/gov/report/${reportId}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      const freshMedia = await api.get(`/api/upload/report/${reportId}`);
      setMedia(freshMedia.data.media);
      setUploadFiles([]); setUploadPreviews([]);
      setMsg("Foto berhasil diupload");
      setTimeout(() => setMsg(""), 3000);
    } catch (err: any) {
      setMsg("Upload gagal: " + (err.response?.data?.error || "Error"));
    }
    setUploading(false);
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><div style={{ width: 40, height: 40, border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#8b5cf6", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto" }} /></div>;
  if (!report) return <div style={{ padding: 40, color: "rgba(255,255,255,0.4)", textAlign: "center" }}>Laporan tidak ditemukan</div>;

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      <button onClick={() => router.back()} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)", fontSize: 13, marginBottom: 24 }}>
        <ArrowLeft size={16} /> Kembali ke Daftar
      </button>

      {msg && <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", color: "#22c55e", padding: "10px 16px", borderRadius: 8, fontSize: 14, marginBottom: 20 }}>{msg}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24 }}>
        {/* Left: Report content */}
        <div>
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 28, marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {report.category_name && <span style={{ padding: "4px 12px", borderRadius: 9999, fontSize: 12, fontWeight: 700, background: `${report.category_color}22`, color: report.category_color, border: `1px solid ${report.category_color}44` }}>{report.category_name}</span>}
              <span className={`status-badge ${statusCfg[report.status]}`}>{statusLbl[report.status]}</span>
              <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 9999, background: "rgba(255,255,255,0.05)", color: report.priority === "critical" ? "#ef4444" : report.priority === "high" ? "#f97316" : "rgba(255,255,255,0.4)", textTransform: "uppercase" as const }}>PRIORITAS: {report.priority}</span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: "white", marginBottom: 8, lineHeight: 1.3 }}>{report.title}</h1>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
              <span>Pelapor: <span style={{ color: "rgba(139,92,246,0.9)", fontWeight: 700 }}>{report.author_display_id || "Anonim"}</span></span>
              <span>{format(new Date(report.created_at), "d MMMM yyyy HH:mm", { locale: id })}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Eye size={12} />{report.view_count}</span>
            </div>
            <div style={{ fontSize: 15, lineHeight: 1.8, color: "rgba(255,255,255,0.75)", whiteSpace: "pre-wrap", marginBottom: 20 }}>{report.content}</div>
            {(report.location_province || report.location_city) && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "rgba(255,255,255,0.4)", fontSize: 13, padding: "10px 14px", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>
                <MapPin size={14} />
                <span>{[report.location_detail, report.location_city, report.location_province].filter(Boolean).join(", ")}</span>
              </div>
            )}

            {/* Media Section */}
            <div style={{ margin: "20px 0", paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700 }}>
                  <ImageIcon size={15} color="#8b5cf6" /> Foto Bukti
                  {media.length > 0 && <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", fontWeight: 400 }}>({media.length})</span>}
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 9999, border: "1px solid rgba(139,92,246,0.4)", color: "#8b5cf6", fontSize: 12, cursor: "pointer", background: "rgba(139,92,246,0.08)", fontWeight: 600 }}>
                  <ImagePlus size={13} /> Tambah Foto
                  <input type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => handleGovUpload(e.target.files)} />
                </label>
              </div>
              {uploadPreviews.length > 0 && (
                <div style={{ background: "rgba(139,92,246,0.05)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 12, padding: 12, marginBottom: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 10 }}>
                    {uploadPreviews.map((src, i) => (
                      <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: 8, overflow: "hidden" }}>
                        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <button onClick={() => { setUploadPreviews(p => p.filter((_,j)=>j!==i)); setUploadFiles(p=>p.filter((_,j)=>j!==i)); }} style={{ position: "absolute", top: 2, right: 2, background: "rgba(0,0,0,0.7)", border: "none", borderRadius: "50%", width: 18, height: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <X size={10} color="white" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button onClick={submitGovUpload} disabled={uploading} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 16px", borderRadius: 8, background: "#8b5cf6", border: "none", color: "white", cursor: "pointer", fontSize: 13, fontWeight: 600, opacity: uploading ? 0.7 : 1 }}>
                    {uploading ? <><Loader2 size={13} style={{ animation: "spin 0.8s linear infinite" }} />Mengupload...</> : <><ImagePlus size={13} />Upload Sekarang</>}
                  </button>
                </div>
              )}
              {media.length === 0 && uploadPreviews.length === 0 && (
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.25)", fontStyle: "italic" }}>Belum ada foto bukti</p>
              )}
              <ImageGallery media={media} />
            </div>

            <div style={{ display: "flex", gap: 16, marginTop: 16, color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><ThumbsUp size={14} />{reactions.support || 0} Dukungan</span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><AlertOctagon size={14} />{reactions.important || 0} Penting</span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MessageCircle size={14} />{comments.length} Komentar</span>
            </div>
          </div>

          {/* Comments */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 16 }}>Komentar & Tanggapan</h3>
            <div style={{ marginBottom: 20 }}>
              <textarea value={comment} onChange={e => setComment(e.target.value)} style={{ ...inputStyle, minHeight: 80, resize: "vertical" as const, fontFamily: "inherit", marginBottom: 10 }} placeholder="Tulis tanggapan resmi..." />
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "rgba(255,255,255,0.5)", cursor: "pointer" }}>
                  <input type="checkbox" checked={commentPublic} onChange={e => setCommentPublic(e.target.checked)} />
                  Tampilkan ke publik
                </label>
                <button onClick={handleAddComment} disabled={saving || !comment.trim()} style={{ marginLeft: "auto", background: saving ? "rgba(139,92,246,0.3)" : "#8b5cf6", color: "white", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                  <Send size={13} /> Kirim
                </button>
              </div>
            </div>
            {comments.map((c, i) => (
              <div key={c.id} style={{ padding: "12px 0", borderBottom: i < comments.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none", display: "flex", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: c.is_government ? "linear-gradient(135deg, #8b5cf6,#6d28d9)" : "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {c.is_government ? <Shield size={14} color="white" /> : <User size={14} color="rgba(255,255,255,0.5)" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: c.is_government ? "#8b5cf6" : "rgba(255,255,255,0.6)", marginBottom: 4 }}>
                    {c.is_government ? `${c.gov_name} · ${c.gov_agency}` : (c.author_display_id || "Anonim")}
                    {c.is_government && <span style={{ marginLeft: 6, background: "rgba(139,92,246,0.2)", color: "#8b5cf6", fontSize: 10, padding: "1px 6px", borderRadius: 9999 }}>RESMI</span>}
                    <span style={{ marginLeft: 8, color: "rgba(255,255,255,0.2)", fontWeight: 400 }}>{formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: id })}</span>
                  </div>
                  <p style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>{c.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Contact reveal */}
          <div style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.25)", borderRadius: 16, padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Lock size={16} color="#8b5cf6" />
              <h3 style={{ fontSize: 14, fontWeight: 700, color: "white" }}>Kontak Rahasia</h3>
            </div>
            {!showContact ? (
              <>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginBottom: 12, lineHeight: 1.6 }}>Kontak pelapor terenkripsi. Ungkap hanya untuk keperluan konfirmasi resmi.</p>
                {report.contact_hint && <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 12 }}>Hint: <span style={{ fontFamily: "monospace", color: "rgba(139,92,246,0.8)" }}>{report.contact_hint}</span></div>}
                <button onClick={handleRevealContact} disabled={contactLoading} style={{ width: "100%", background: "#8b5cf6", color: "white", border: "none", borderRadius: 10, padding: "10px", cursor: "pointer", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Unlock size={14} />{contactLoading ? "Memuat..." : "Ungkap Kontak"}
                </button>
              </>
            ) : contact ? (
              <div style={{ background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 11, color: "rgba(139,92,246,0.8)", fontWeight: 700, marginBottom: 4, textTransform: "uppercase" as const, letterSpacing: "0.05em" }}>KONTAK TERUNGKAP</div>
                {contact.contact ? (
                  <div style={{ fontFamily: "monospace", fontSize: 15, color: "#8b5cf6", fontWeight: 700 }}>{contact.contact}</div>
                ) : (
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>Pelapor tidak mencantumkan kontak</div>
                )}
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 6 }}>ID: {contact.displayId}</div>
              </div>
            ) : <div style={{ color: "#ef4444", fontSize: 13 }}>{msg}</div>}
          </div>

          {/* Update Status */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "white", marginBottom: 14 }}>Perbarui Status</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <select style={inputStyle} value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                {statusOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <select style={inputStyle} value={newPriority} onChange={e => setNewPriority(e.target.value)}>
                {priorityOptions.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
              <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" as const, fontFamily: "inherit" }} placeholder="Catatan internal (opsional)..." value={note} onChange={e => setNote(e.target.value)} />
              <button onClick={handleUpdateStatus} disabled={saving} style={{ background: saving ? "rgba(34,197,94,0.3)" : "#22c55e", color: "white", border: "none", borderRadius: 10, padding: "10px", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>

          {/* Internal Notes */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "white", marginBottom: 12 }}>Catatan Internal</h3>
            {notes.length === 0 ? (
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>Belum ada catatan</p>
            ) : notes.map((n, i) => (
              <div key={n.id} style={{ padding: "10px 0", borderBottom: i < notes.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
                <div style={{ fontSize: 11, color: "rgba(139,92,246,0.7)", fontWeight: 700, marginBottom: 4 }}>{n.full_name} · {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: id })}</div>
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>{n.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}