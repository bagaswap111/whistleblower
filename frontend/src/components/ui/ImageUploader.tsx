"use client";
import { useState, useRef, useCallback } from "react";
import api from "@/lib/api";
import { Upload, X, ImageIcon, Loader2, ZoomIn } from "lucide-react";

interface UploadedFile {
  url: string;
  originalName: string;
  size: number;
  mediaId?: string;
  preview?: string;
}

interface ImageUploaderProps {
  reportId: string;
  isGovernment?: boolean;
  existingMedia?: { id: string; file_url: string; file_type: string }[];
  onUploaded?: (files: UploadedFile[]) => void;
  readonly?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function ImageUploader({ reportId, isGovernment = false, existingMedia = [], onUploaded, readonly = false }: ImageUploaderProps) {
  const [files, setFiles] = useState<UploadedFile[]>(
    existingMedia.map(m => ({ url: m.file_url, originalName: m.file_url.split("/").pop() || "", size: 0, mediaId: m.id }))
  );
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = useCallback(async (selectedFiles: FileList | File[]) => {
    const arr = Array.from(selectedFiles);
    if (arr.length === 0) return;
    
    // Validate
    for (const f of arr) {
      if (f.size > 5 * 1024 * 1024) { setError(`${f.name} terlalu besar (maks 5MB)`); return; }
      if (!f.type.startsWith("image/")) { setError(`${f.name} bukan file gambar`); return; }
    }
    
    setError(""); setUploading(true);
    try {
      const formData = new FormData();
      arr.forEach(f => formData.append("images", f));
      
      const endpoint = isGovernment
        ? `/api/upload/gov/report/${reportId}`
        : `/api/upload/report/${reportId}`;
      
      const res = await api.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      const newFiles: UploadedFile[] = res.data.uploaded.map((u: any) => ({
        url: u.url,
        originalName: u.originalName,
        size: u.size,
        preview: URL.createObjectURL(arr.find(f => f.name === u.originalName) || arr[0])
      }));
      
      setFiles(prev => [...prev, ...newFiles]);
      onUploaded?.(newFiles);
    } catch (err: any) {
      setError(err.response?.data?.error || "Upload gagal");
    }
    setUploading(false);
  }, [reportId, isGovernment, onUploaded]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    if (!readonly) upload(e.dataTransfer.files);
  };

  const handleDelete = async (file: UploadedFile, idx: number) => {
    if (file.mediaId) {
      try { await api.delete(`/api/upload/${file.mediaId}`); } catch {}
    }
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const getImageUrl = (url: string) => url.startsWith("http") ? url : `${API_URL}${url}`;

  return (
    <div>
      {/* Upload Zone */}
      {!readonly && (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          style={{
            border: `2px dashed ${dragOver ? "var(--accent)" : "var(--border)"}`,
            borderRadius: 12,
            padding: "20px",
            textAlign: "center",
            cursor: "pointer",
            background: dragOver ? "rgba(29,155,240,0.05)" : "var(--bg-secondary)",
            transition: "all 0.2s",
            marginBottom: files.length > 0 ? 12 : 0
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: "none" }}
            onChange={e => e.target.files && upload(e.target.files)}
          />
          {uploading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--text-muted)" }}>
              <Loader2 size={20} style={{ animation: "spin 0.8s linear infinite" }} />
              <span style={{ fontSize: 14 }}>Mengupload...</span>
            </div>
          ) : (
            <>
              <Upload size={24} style={{ color: "var(--text-muted)", marginBottom: 8 }} />
              <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 2 }}>
                <strong>Klik</strong> atau seret gambar ke sini
              </p>
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>JPG, PNG, GIF, WEBP — maks 5MB per file, hingga 5 gambar</p>
            </>
          )}
        </div>
      )}

      {error && (
        <div style={{ padding: "8px 12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, color: "#ef4444", fontSize: 13, marginBottom: 10 }}>
          {error}
        </div>
      )}

      {/* Image grid */}
      {files.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 8 }}>
          {files.map((file, idx) => (
            <div key={idx} style={{ position: "relative", aspectRatio: "1", borderRadius: 10, overflow: "hidden", background: "var(--bg-secondary)", border: "1px solid var(--border)", group: "true" } as any}>
              <img
                src={file.preview || getImageUrl(file.url)}
                alt={file.originalName}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                onError={e => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3Ctext fill='%23666' font-size='12' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3EGambar%3C/text%3E%3C/svg%3E"; }}
              />
              {/* Overlay buttons */}
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0)", transition: "background 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,0.5)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,0)"}
              >
                <button
                  onClick={e => { e.stopPropagation(); setLightbox(file.preview || getImageUrl(file.url)); }}
                  style={{ background: "rgba(255,255,255,0.9)", border: "none", borderRadius: "50%", width: 28, height: 28, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.2s" }}
                  className="img-btn"
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                >
                  <ZoomIn size={14} color="#000" />
                </button>
                {!readonly && (
                  <button
                    onClick={e => { e.stopPropagation(); handleDelete(file, idx); }}
                    style={{ background: "rgba(239,68,68,0.9)", border: "none", borderRadius: "50%", width: 28, height: 28, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.2s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                  >
                    <X size={14} color="#fff" />
                  </button>
                )}
              </div>
              <style>{`.img-btn { opacity: 0 !important; } div:hover .img-btn { opacity: 1 !important; }`}</style>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.92)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, cursor: "zoom-out" }}
        >
          <button onClick={() => setLightbox(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.1)", border: "none", borderRadius: "50%", width: 40, height: 40, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
            <X size={20} />
          </button>
          <img src={lightbox} alt="Preview" style={{ maxWidth: "90vw", maxHeight: "90vh", objectFit: "contain", borderRadius: 8, boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }} onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

// Read-only image gallery for display
export function ImageGallery({ media }: { media: { id: string; file_url: string }[] }) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  const getUrl = (url: string) => url.startsWith("http") ? url : `${API_URL}${url}`;

  if (!media.length) return null;

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8, marginTop: 12 }}>
        {media.map((m, i) => (
          <div key={m.id} onClick={() => setLightbox(getUrl(m.file_url))} style={{ aspectRatio: "4/3", borderRadius: 10, overflow: "hidden", cursor: "zoom-in", border: "1px solid var(--border)", background: "var(--bg-secondary)" }}>
            <img src={getUrl(m.file_url)} alt={`Foto ${i+1}`} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.2s" }}
              onMouseEnter={e => (e.target as HTMLImageElement).style.transform = "scale(1.05)"}
              onMouseLeave={e => (e.target as HTMLImageElement).style.transform = "scale(1)"}
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          </div>
        ))}
      </div>

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.92)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, cursor: "zoom-out" }}>
          <button onClick={() => setLightbox(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.1)", border: "none", borderRadius: "50%", width: 40, height: 40, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
            <X size={20} />
          </button>
          <img src={lightbox} alt="Preview" style={{ maxWidth: "90vw", maxHeight: "90vh", objectFit: "contain", borderRadius: 8 }} onClick={e => e.stopPropagation()} />
        </div>
      )}
    </>
  );
}
