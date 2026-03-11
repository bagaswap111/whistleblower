"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Shield, Eye, EyeOff, Lock } from "lucide-react";

export default function GovLoginPage() {
  const router = useRouter();
  const { setGovAuth } = useAuthStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true); setError("");
    try {
      const res = await api.post("/api/auth/gov/login", { username, password });
      setGovAuth(res.data.token, res.data.official);
      router.push("/government");
    } catch (err: any) {
      setError(err.response?.data?.error || "Gagal masuk");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #0a0a0f, #0f0f1a)", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "linear-gradient(135deg, #8b5cf6, #6d28d9)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", boxShadow: "0 8px 32px rgba(139,92,246,0.3)" }}>
            <Shield size={36} color="white" />
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 900, color: "white", marginBottom: 8 }}>Portal Pejabat</h1>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Sistem Manajemen Aduan Whistleblower</p>
        </div>

        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 20, padding: 36, backdropFilter: "blur(12px)" }}>
          {error && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "12px 16px", borderRadius: 8, fontSize: 14, marginBottom: 20 }}>{error}</div>}
          
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8, color: "rgba(139,92,246,0.9)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Username</label>
              <input 
                value={username} onChange={e => setUsername(e.target.value)}
                style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 10, color: "white", padding: "12px 16px", fontSize: 15, outline: "none", transition: "border-color 0.15s" }}
                placeholder="Username pejabat"
                onFocus={e => (e.target as HTMLInputElement).style.borderColor = "#8b5cf6"}
                onBlur={e => (e.target as HTMLInputElement).style.borderColor = "rgba(139,92,246,0.3)"}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 8, color: "rgba(139,92,246,0.9)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Password</label>
              <div style={{ position: "relative" }}>
                <input 
                  type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                  style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 10, color: "white", padding: "12px 44px 12px 16px", fontSize: 15, outline: "none" }}
                  placeholder="••••••••"
                  onKeyDown={e => e.key === "Enter" && handleSubmit()}
                />
                <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)" }}>
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button onClick={handleSubmit} disabled={loading}
              style={{ background: loading ? "rgba(139,92,246,0.5)" : "linear-gradient(135deg, #8b5cf6, #6d28d9)", color: "white", border: "none", borderRadius: 12, padding: "14px", fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8, transition: "all 0.15s", boxShadow: loading ? "none" : "0 4px 20px rgba(139,92,246,0.3)" }}
            >
              <Lock size={18} />
              {loading ? "Memverifikasi..." : "Masuk ke Portal"}
            </button>
          </div>

          <div style={{ marginTop: 24, padding: "12px 16px", background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, fontSize: 12, color: "rgba(255,255,255,0.5)", textAlign: "center" }}>
            Default: <code style={{ color: "rgba(139,92,246,0.9)" }}>admin</code> / <code style={{ color: "rgba(139,92,246,0.9)" }}>Admin@123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
