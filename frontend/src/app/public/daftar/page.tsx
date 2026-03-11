"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Shield, Eye, EyeOff, Copy, CheckCircle } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { setUserAuth } = useAuthStore();
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [contact, setContact] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newId, setNewId] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!password || password.length < 6) { setError("Password minimal 6 karakter"); return; }
    if (password !== confirmPass) { setError("Password tidak sama"); return; }
    setLoading(true); setError("");
    try {
      const res = await api.post("/api/auth/register", { password, contact: contact || undefined });
      setNewId(res.data.user.displayId);
      setUserAuth(res.data.token, res.data.user);
    } catch (err: any) {
      setError(err.response?.data?.error || "Gagal mendaftar");
    }
    setLoading(false);
  };

  const copyId = () => {
    navigator.clipboard.writeText(newId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (newId) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: 40, textAlign: "center" }}>
        <CheckCircle size={56} color="#22c55e" style={{ marginBottom: 16 }} />
        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Akun Berhasil Dibuat!</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 24 }}>Simpan ID ini dengan aman. ID ini adalah identitas anonim Anda.</p>
        <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px", marginBottom: 24 }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>ID WHISTLEBLOWER ANDA</div>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "0.05em", color: "#1d9bf0", fontFamily: "monospace" }}>{newId}</div>
        </div>
        <button onClick={copyId} className="btn-outline" style={{ marginBottom: 12, width: "100%", justifyContent: "center" }}>
          {copied ? <><CheckCircle size={16} /> Tersalin!</> : <><Copy size={16} /> Salin ID</>}
        </button>
        <button className="btn-primary" onClick={() => router.push("/public")} style={{ width: "100%", justifyContent: "center" }}>
          Mulai Melapor
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: 40 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg, #22c55e, #16a34a)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Shield size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>Daftar Anonim</h1>
          <p style={{ color: "var(--text-muted)", fontSize: 13, lineHeight: 1.6 }}>Identitas Anda akan dilindungi. Kontak opsional hanya untuk konfirmasi rahasia dari pejabat.</p>
        </div>
        
        {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "12px 16px", borderRadius: 8, fontSize: 14, marginBottom: 16 }}>{error}</div>}
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>Password</label>
            <div style={{ position: "relative" }}>
              <input className="input-field" type={showPass ? "text" : "password"} placeholder="Minimal 6 karakter" value={password} onChange={e => setPassword(e.target.value)} style={{ paddingRight: 44 }} />
              <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>Konfirmasi Password</label>
            <input className="input-field" type="password" placeholder="Ulangi password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4, color: "var(--text-secondary)" }}>
              Kontak <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Opsional, terenkripsi)</span>
            </label>
            <input className="input-field" placeholder="No. HP atau Email (dienkripsi, hanya untuk konfirmasi)" value={contact} onChange={e => setContact(e.target.value)} />
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Hanya tersedia untuk pejabat terverifikasi dalam penanganan kasus Anda.</p>
          </div>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading} style={{ justifyContent: "center", opacity: loading ? 0.7 : 1, marginTop: 8 }}>
            {loading ? "Mendaftar..." : "Buat Akun Anonim"}
          </button>
          <p style={{ textAlign: "center", fontSize: 14, color: "var(--text-muted)" }}>
            Sudah punya akun?{" "}
            <Link href="/public/masuk" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>Masuk</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
