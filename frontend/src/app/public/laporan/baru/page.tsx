"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Category } from "@/types";
import { ArrowLeft, Send, MapPin, Tag, ImagePlus, X, Loader2, CheckCircle2 } from "lucide-react";

const PROVINCES = ["Aceh","Sumatera Utara","Sumatera Barat","Riau","Kepulauan Riau","Jambi","Sumatera Selatan","Kepulauan Bangka Belitung","Bengkulu","Lampung","DKI Jakarta","Jawa Barat","Banten","Jawa Tengah","DI Yogyakarta","Jawa Timur","Bali","Nusa Tenggara Barat","Nusa Tenggara Timur","Kalimantan Barat","Kalimantan Tengah","Kalimantan Selatan","Kalimantan Timur","Kalimantan Utara","Sulawesi Utara","Gorontalo","Sulawesi Tengah","Sulawesi Barat","Sulawesi Selatan","Sulawesi Tenggara","Maluku","Maluku Utara","Papua","Papua Barat","Papua Tengah","Papua Pegunungan","Papua Selatan","Papua Barat Daya"];

interface PreviewFile { file: File; preview: string; }

export default function CreateReportPage() {
  const router = useRouter();
  const { token, user, initFromStorage } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ title: "", content: "", locationProvince: "", locationCity: "", locationDetail: "", categoryId: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initFromStorage();
    api.get("/api/categories").then(r => setCategories(r.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token && typeof window !== "undefined") router.push("/public/masuk");
  }, [token]);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files).filter(f => f.type.startsWith("image/") && f.size <= 5 * 1024 * 1024);
    if (valid.length !== files.length) setError("Beberapa file diabaikan (bukan gambar atau >5MB)");
    const newPreviews = valid.map(f => ({ file: f, preview: URL.createObjectURL(f) }));
    setPreviews(prev => [...prev, ...newPreviews].slice(0, 5));
  };

  const removePreview = (idx: number) => {
    URL.revokeObjectURL(previews[idx].preview);
    setPreviews(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.content.trim()) { setError("Judul dan isi laporan wajib diisi"); return; }
    setLoading(true); setError("");
    try {
      // Step 1: create report
      const res = await api.post("/api/reports", { ...form, categoryId: form.categoryId || undefined });
      const reportId = res.data.report.id;

      // Step 2: upload images if any
      if (previews.length > 0) {
        setUploadProgress("Mengupload gambar...");
        const formData = new FormData();
        previews.forEach(p => formData.append("images", p.file));
        await api.post(`/api/upload/report/${reportId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }

      router.push(`/public/laporan/${reportId}`);
    } catch (err: any) {
      setError(err.response?.data?.error || "Gagal membuat laporan");
      setLoading(false);
    }
  };

  const charCount = form.content.length;

  return (
    <div>
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(15,15,15,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)", padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => router.back()} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-primary)", padding: 6, borderRadius: "50%", display: "flex" }}>
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ fontSize: 18, fontWeight: 800 }}>Buat Laporan</h1>
        </div>
        <button className="btn-primary" onClick={handleSubmit} disabled={loading} style={{ padding: "8px 20px", opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", gap: 6 }}>
          {loading ? <><Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />{uploadProgress || "Mengirim..."}</> : <><Send size={14} />Kirim</>}
        </button>
      </div>

      <div style={{ padding: "24px 20px", maxWidth: 680, margin: "0 auto" }}>
        {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "12px 16px", borderRadius: 8, fontSize: 14, marginBottom: 20 }}>{error}</div>}

        <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 20 }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, #22c55e, #16a34a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "white", flexShrink: 0 }}>
            {user?.displayId?.slice(-2) || "??"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8 }}>{user?.displayId || "Anonim"}</div>
            <input
              className="input-field"
              placeholder="Judul laporan yang jelas dan spesifik..."
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              maxLength={300}
              style={{ marginBottom: 12, fontSize: 18, fontWeight: 700, background: "transparent", border: "none", borderBottom: "1px solid var(--border)", borderRadius: 0, padding: "8px 0" }}
            />
            <textarea
              className="textarea-field"
              placeholder="Jelaskan kejadian secara detail: apa yang terjadi, siapa yang terlibat, kapan, dan bukti yang Anda miliki..."
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              style={{ minHeight: 180, background: "transparent", border: "none", padding: "8px 0", fontSize: 16 }}
            />
            <div style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "right", marginBottom: 16 }}>{charCount}/5000</div>

            {/* Image upload section */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 10 }}>
                <ImagePlus size={14} /> Lampiran Foto <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>(opsional, maks 5 gambar)</span>
              </label>

              {/* Drop zone */}
              <div
                onClick={() => inputRef.current?.click()}
                onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                style={{ border: `2px dashed ${dragOver ? "var(--accent)" : "rgba(255,255,255,0.12)"}`, borderRadius: 12, padding: "16px", textAlign: "center", cursor: "pointer", background: dragOver ? "rgba(29,155,240,0.04)" : "rgba(255,255,255,0.02)", transition: "all 0.2s", marginBottom: previews.length > 0 ? 10 : 0 }}
              >
                <input ref={inputRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => addFiles(e.target.files)} />
                <ImagePlus size={20} style={{ color: "var(--text-muted)", marginBottom: 6 }} />
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Klik atau seret foto ke sini</p>
                <p style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginTop: 2 }}>JPG · PNG · GIF · WEBP — maks 5MB per file</p>
              </div>

              {/* Preview grid */}
              {previews.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                  {previews.map((p, i) => (
                    <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: 8, overflow: "hidden", border: "1px solid var(--border)" }}>
                      <img src={p.preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button onClick={() => removePreview(i)} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <X size={12} color="white" />
                      </button>
                    </div>
                  ))}
                  {previews.length < 5 && (
                    <div onClick={() => inputRef.current?.click()} style={{ aspectRatio: "1", borderRadius: 8, border: "2px dashed rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)" }}>
                      <ImagePlus size={20} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Category */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
                <Tag size={14} /> Kategori
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {categories.map(cat => (
                  <button key={cat.id} onClick={() => setForm(f => ({ ...f, categoryId: String(cat.id) }))}
                    style={{ padding: "6px 14px", borderRadius: 9999, fontSize: 13, fontWeight: 600, cursor: "pointer", border: `1px solid ${form.categoryId === String(cat.id) ? cat.color : "var(--border)"}`, background: form.categoryId === String(cat.id) ? `${cat.color}22` : "transparent", color: form.categoryId === String(cat.id) ? cat.color : "var(--text-muted)", transition: "all 0.15s" }}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 12 }}>
                <MapPin size={14} /> Lokasi Kejadian
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <select className="input-field" value={form.locationProvince} onChange={e => setForm(f => ({ ...f, locationProvince: e.target.value }))} style={{ appearance: "none" }}>
                  <option value="">Pilih Provinsi</option>
                  {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <input className="input-field" placeholder="Kota/Kabupaten" value={form.locationCity} onChange={e => setForm(f => ({ ...f, locationCity: e.target.value }))} />
              </div>
              <input className="input-field" placeholder="Detail lokasi (nama jalan, kantor, dll.)" value={form.locationDetail} onChange={e => setForm(f => ({ ...f, locationDetail: e.target.value }))} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
