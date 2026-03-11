"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Shield, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { setUserAuth } = useAuthStore();
  const [displayId, setDisplayId] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!displayId || !password) { setError("Semua field harus diisi"); return; }
    setLoading(true); setError("");
    try {
      const res = await api.post("/api/auth/login", { displayId, password });
      setUserAuth(res.data.token, res.data.user);
      router.push("/public");
    } catch (err: any) {
      setError(err.response?.data?.error || "Gagal masuk");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: 40 }}>
        <button onClick={() => router.back()} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", marginBottom: 24, display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
          <ArrowLeft size={16} /> Kembali
        </button>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg, #1d9bf0, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Shield size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>Masuk</h1>
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Masuk dengan ID anonim Anda</p>
        </div>
        
        {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "12px 16px", borderRadius: 8, fontSize: 14, marginBottom: 16 }}>{error}</div>}
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>ID Whistleblower</label>
            <input className="input-field" placeholder="WB-2024-XXXXXX" value={displayId} onChange={e => setDisplayId(e.target.value)} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>Password</label>
            <div style={{ position: "relative" }}>
              <input className="input-field" type={showPass ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} style={{ paddingRight: 44 }} onKeyDown={e => e.key === "Enter" && handleSubmit()} />
              <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading} style={{ justifyContent: "center", opacity: loading ? 0.7 : 1, marginTop: 8 }}>
            {loading ? "Memproses..." : "Masuk"}
          </button>
          <p style={{ textAlign: "center", fontSize: 14, color: "var(--text-muted)" }}>
            Belum punya akun?{" "}
            <Link href="/public/daftar" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>Daftar anonim</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
