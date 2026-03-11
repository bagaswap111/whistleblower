"use client";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  Users, UserPlus, Pencil, Trash2, KeyRound, Shield, ShieldCheck,
  ShieldAlert, Building2, CheckCircle2, XCircle, Eye, EyeOff,
  Search, X, Loader2, ChevronDown, AlertTriangle
} from "lucide-react";

const ROLES = [
  { value: "admin",   label: "Admin",    color: "#ef4444", desc: "Akses penuh termasuk manajemen user" },
  { value: "analyst", label: "Analis",   color: "#1d9bf0", desc: "Dapat mengelola laporan" },
  { value: "viewer",  label: "Peninjau", color: "#6b7280", desc: "Hanya bisa melihat laporan" },
];

const AGENCIES = [
  "Inspektorat","Dinas Pendidikan","Dinas Kesehatan","Dinas PU","Dinas Perhubungan",
  "Dinas Lingkungan Hidup","Dinas Sosial","Dinas Tenaga Kerja","Dinas Kependudukan",
  "Dinas Pertanian","Dinas Perdagangan","Dinas Pariwisata","Dinas Komunikasi",
  "Badan Keuangan Daerah","Badan Kepegawaian","Badan Perencanaan","Badan Penghubung",
  "Satuan Polisi PP","Biro Hukum","Biro Umum","Biro Organisasi","Sekretariat Daerah",
  "Sekretariat DPRD","RSUD","BPBD","KPU","Kejaksaan","Kepolisian","Lainnya"
];

interface Official {
  id: string;
  username: string;
  full_name: string;
  agency: string;
  role: string;
  is_active: boolean;
  assigned_count: number;
  created_at: string;
}

interface FormData {
  username: string; password: string; confirmPassword: string;
  fullName: string; agency: string; customAgency: string; role: string;
}

const emptyForm: FormData = {
  username: "", password: "", confirmPassword: "",
  fullName: "", agency: "", customAgency: "", role: "analyst"
};

export default function OfficialsManagementPage() {
  const [officials, setOfficials] = useState<Official[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Modal states
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Official | null>(null);
  const [resetTarget, setResetTarget] = useState<Official | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Official | null>(null);

  const [form, setForm] = useState<FormData>(emptyForm);
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const toast = (type: "ok" | "err", text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = async () => {
    try {
      const res = await api.get("/api/government/officials");
      setOfficials(res.data.officials);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    const agency = form.agency === "Lainnya" ? form.customAgency : form.agency;
    if (!form.username || !form.password || !form.fullName || !agency) {
      toast("err", "Semua field wajib diisi"); return;
    }
    if (form.password !== form.confirmPassword) {
      toast("err", "Konfirmasi password tidak cocok"); return;
    }
    if (form.password.length < 6) {
      toast("err", "Password minimal 6 karakter"); return;
    }
    setSaving(true);
    try {
      await api.post("/api/government/officials", {
        username: form.username, password: form.password,
        fullName: form.fullName, agency, role: form.role
      });
      toast("ok", `Akun ${form.username} berhasil dibuat`);
      setShowCreate(false); setForm(emptyForm);
      load();
    } catch (err: any) {
      toast("err", err.response?.data?.error || "Gagal membuat akun");
    }
    setSaving(false);
  };

  const handleEdit = async () => {
    if (!editTarget) return;
    const agency = form.agency === "Lainnya" ? form.customAgency : form.agency;
    setSaving(true);
    try {
      await api.put(`/api/government/officials/${editTarget.id}`, {
        fullName: form.fullName, agency, role: form.role
      });
      toast("ok", "Profil berhasil diperbarui");
      setEditTarget(null); setForm(emptyForm);
      load();
    } catch (err: any) {
      toast("err", err.response?.data?.error || "Gagal menyimpan");
    }
    setSaving(false);
  };

  const handleToggleActive = async (o: Official) => {
    try {
      await api.put(`/api/government/officials/${o.id}`, { isActive: !o.is_active });
      toast("ok", `${o.full_name} ${!o.is_active ? "diaktifkan" : "dinonaktifkan"}`);
      load();
    } catch {
      toast("err", "Gagal mengubah status");
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || newPassword.length < 6) {
      toast("err", "Password minimal 6 karakter"); return;
    }
    setSaving(true);
    try {
      await api.post(`/api/government/officials/${resetTarget.id}/reset-password`, { newPassword });
      toast("ok", `Password ${resetTarget.username} berhasil direset`);
      setResetTarget(null); setNewPassword("");
    } catch (err: any) {
      toast("err", err.response?.data?.error || "Gagal reset password");
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/api/government/officials/${deleteTarget.id}`);
      toast("ok", `Akun ${deleteTarget.username} dihapus`);
      setDeleteTarget(null); load();
    } catch (err: any) {
      toast("err", err.response?.data?.error || "Gagal menghapus");
    }
    setSaving(false);
  };

  const openEdit = (o: Official) => {
    setEditTarget(o);
    setForm({ ...emptyForm, fullName: o.full_name, agency: AGENCIES.includes(o.agency) ? o.agency : "Lainnya", customAgency: AGENCIES.includes(o.agency) ? "" : o.agency, role: o.role });
  };

  const filtered = officials.filter(o => {
    const q = search.toLowerCase();
    const matchSearch = !q || o.full_name.toLowerCase().includes(q) || o.username.toLowerCase().includes(q) || o.agency.toLowerCase().includes(q);
    const matchRole = !roleFilter || o.role === roleFilter;
    return matchSearch && matchRole;
  });

  const getRoleBadge = (role: string) => {
    const r = ROLES.find(x => x.value === role);
    return r || { label: role, color: "#6b7280" };
  };

  // Shared modal overlay style
  const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(4px)" };
  const modal: React.CSSProperties = { background: "#111118", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, padding: 28, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" };

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      {/* Toast */}
      {msg && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 2000, padding: "12px 20px", borderRadius: 12, background: msg.type === "ok" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", border: `1px solid ${msg.type === "ok" ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`, color: msg.type === "ok" ? "#22c55e" : "#ef4444", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, boxShadow: "0 8px 30px rgba(0,0,0,0.3)" }}>
          {msg.type === "ok" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {msg.text}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "white", marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}>
            <Users size={26} color="#8b5cf6" /> Manajemen Pejabat
          </h1>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Kelola akun pejabat yang dapat mengakses sistem aduan</p>
        </div>
        <button onClick={() => { setShowCreate(true); setForm(emptyForm); }}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", borderRadius: 12, background: "#8b5cf6", border: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: 700, transition: "opacity 0.15s" }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.85"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}>
          <UserPlus size={16} /> Tambah Pejabat
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Total Pejabat", value: officials.length, icon: Users, color: "#8b5cf6" },
          { label: "Aktif", value: officials.filter(o => o.is_active).length, icon: CheckCircle2, color: "#22c55e" },
          { label: "Nonaktif", value: officials.filter(o => !o.is_active).length, icon: XCircle, color: "#ef4444" },
          { label: "Admin", value: officials.filter(o => o.role === "admin").length, icon: ShieldAlert, color: "#f59e0b" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "white", lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 3 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.3)" }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama, username, atau instansi..."
            style={{ width: "100%", padding: "10px 14px 10px 40px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "white", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
          style={{ padding: "10px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "white", fontSize: 14, outline: "none" }}>
          <option value="">Semua Role</option>
          {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: "center" }}>
            <Loader2 size={32} style={{ animation: "spin 0.8s linear infinite", color: "#8b5cf6" }} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: "center", color: "rgba(255,255,255,0.3)" }}>
            <Users size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
            <p>Tidak ada pejabat ditemukan</p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Pejabat", "Instansi/Dinas", "Role", "Status", "Laporan", "Aksi"].map(h => (
                  <th key={h} style={{ padding: "14px 20px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((o, idx) => {
                const role = getRoleBadge(o.role);
                return (
                  <tr key={o.id} style={{ borderBottom: idx < filtered.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none", opacity: o.is_active ? 1 : 0.5 }}>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 38, height: 38, borderRadius: "50%", background: `linear-gradient(135deg, ${role.color}66, ${role.color}33)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, color: "white", flexShrink: 0 }}>
                          {o.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: "white" }}>{o.full_name}</div>
                          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>@{o.username}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
                        <Building2 size={13} style={{ flexShrink: 0 }} /> {o.agency}
                      </div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <span style={{ padding: "4px 12px", borderRadius: 9999, fontSize: 12, fontWeight: 700, background: `${role.color}18`, color: role.color, border: `1px solid ${role.color}33` }}>
                        {role.label}
                      </span>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <button onClick={() => handleToggleActive(o)}
                        style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 12px", borderRadius: 9999, fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${o.is_active ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.1)"}`, background: o.is_active ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.04)", color: o.is_active ? "#22c55e" : "rgba(255,255,255,0.4)", transition: "all 0.15s" }}>
                        {o.is_active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {o.is_active ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>
                    <td style={{ padding: "16px 20px", fontSize: 13, color: "rgba(255,255,255,0.4)", textAlign: "center" }}>
                      {o.assigned_count || 0}
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => openEdit(o)} title="Edit profil"
                          style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(29,155,240,0.1)", border: "1px solid rgba(29,155,240,0.2)", color: "#1d9bf0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => { setResetTarget(o); setNewPassword(""); }} title="Reset password"
                          style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", color: "#f59e0b", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                          <KeyRound size={14} />
                        </button>
                        <button onClick={() => setDeleteTarget(o)} title="Hapus akun"
                          style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── CREATE MODAL ── */}
      {showCreate && (
        <div style={overlay} onClick={() => setShowCreate(false)}>
          <div style={modal} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                <UserPlus size={20} color="#8b5cf6" /> Tambah Pejabat Baru
              </h2>
              <button onClick={() => setShowCreate(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)", padding: 4 }}><X size={20} /></button>
            </div>
            <OfficialForm form={form} setForm={setForm} showPwd={showPwd} setShowPwd={setShowPwd} isCreate />
            <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
              <button onClick={() => setShowCreate(false)} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 14 }}>Batal</button>
              <button onClick={handleCreate} disabled={saving} style={{ flex: 2, padding: "11px", borderRadius: 10, background: "#8b5cf6", border: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: saving ? 0.7 : 1 }}>
                {saving ? <><Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />Menyimpan...</> : <><UserPlus size={14} />Buat Akun</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT MODAL ── */}
      {editTarget && (
        <div style={overlay} onClick={() => setEditTarget(null)}>
          <div style={modal} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                <Pencil size={18} color="#1d9bf0" /> Edit Profil
              </h2>
              <button onClick={() => setEditTarget(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)" }}><X size={20} /></button>
            </div>
            <div style={{ marginBottom: 14, padding: "10px 14px", background: "rgba(29,155,240,0.06)", border: "1px solid rgba(29,155,240,0.15)", borderRadius: 8, fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
              Username: <strong style={{ color: "white" }}>@{editTarget.username}</strong> (tidak bisa diubah)
            </div>
            <OfficialForm form={form} setForm={setForm} showPwd={false} setShowPwd={() => {}} isCreate={false} />
            <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
              <button onClick={() => setEditTarget(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 14 }}>Batal</button>
              <button onClick={handleEdit} disabled={saving} style={{ flex: 2, padding: "11px", borderRadius: 10, background: "#1d9bf0", border: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: saving ? 0.7 : 1 }}>
                {saving ? <><Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />Menyimpan...</> : <><CheckCircle2 size={14} />Simpan Perubahan</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── RESET PASSWORD MODAL ── */}
      {resetTarget && (
        <div style={overlay} onClick={() => setResetTarget(null)}>
          <div style={{ ...modal, maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                <KeyRound size={18} color="#f59e0b" /> Reset Password
              </h2>
              <button onClick={() => setResetTarget(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)" }}><X size={20} /></button>
            </div>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", marginBottom: 20 }}>
              Reset password untuk <strong style={{ color: "white" }}>{resetTarget.full_name}</strong> (@{resetTarget.username})
            </p>
            <label style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.4)", textTransform: "uppercase" as const, letterSpacing: "0.05em", display: "block", marginBottom: 6 }}>Password Baru</label>
            <div style={{ position: "relative" }}>
              <input type={showPwd ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimal 6 karakter"
                style={{ width: "100%", padding: "11px 42px 11px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "white", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
              <button onClick={() => setShowPwd(p => !p)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)" }}>
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={() => setResetTarget(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 14 }}>Batal</button>
              <button onClick={handleResetPassword} disabled={saving || newPassword.length < 6} style={{ flex: 2, padding: "11px", borderRadius: 10, background: "#f59e0b", border: "none", color: "black", cursor: "pointer", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: (saving || newPassword.length < 6) ? 0.5 : 1 }}>
                {saving ? <><Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />Mereset...</> : <><KeyRound size={14} />Reset Password</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRM MODAL ── */}
      {deleteTarget && (
        <div style={overlay} onClick={() => setDeleteTarget(null)}>
          <div style={{ ...modal, maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: "center", padding: "8px 0 20px" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <AlertTriangle size={26} color="#ef4444" />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Hapus Akun Pejabat?</h2>
              <p style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
                Akun <strong style={{ color: "white" }}>{deleteTarget.full_name}</strong> (@{deleteTarget.username}) akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setDeleteTarget(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 14 }}>Batal</button>
              <button onClick={handleDelete} disabled={saving} style={{ flex: 1, padding: "11px", borderRadius: 10, background: "#ef4444", border: "none", color: "white", cursor: "pointer", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: saving ? 0.7 : 1 }}>
                {saving ? <><Loader2 size={14} style={{ animation: "spin 0.8s linear infinite" }} />Menghapus...</> : <><Trash2 size={14} />Hapus</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Shared form component ──
function OfficialForm({ form, setForm, showPwd, setShowPwd, isCreate }: {
  form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>>;
  showPwd: boolean; setShowPwd: (v: boolean) => void; isCreate: boolean;
}) {
  const AGENCIES = ["Inspektorat","Dinas Pendidikan","Dinas Kesehatan","Dinas PU","Dinas Perhubungan","Dinas Lingkungan Hidup","Dinas Sosial","Dinas Tenaga Kerja","Dinas Kependudukan","Dinas Pertanian","Dinas Perdagangan","Dinas Pariwisata","Dinas Komunikasi","Badan Keuangan Daerah","Badan Kepegawaian","Badan Perencanaan","Badan Penghubung","Satuan Polisi PP","Biro Hukum","Biro Umum","Biro Organisasi","Sekretariat Daerah","Sekretariat DPRD","RSUD","BPBD","KPU","Kejaksaan","Kepolisian","Lainnya"];
  const ROLES = [{ value: "admin", label: "Admin", desc: "Akses penuh + manajemen user" }, { value: "analyst", label: "Analis", desc: "Kelola & tindaklanjuti laporan" }, { value: "viewer", label: "Peninjau", desc: "Hanya bisa melihat laporan" }];

  const inputStyle: React.CSSProperties = { width: "100%", padding: "11px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "white", fontSize: 14, outline: "none", boxSizing: "border-box" };
  const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 6 };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {isCreate && (
          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Username</label>
            <input style={inputStyle} placeholder="Contoh: budi.santoso" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, ".") }))} />
          </div>
        )}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={labelStyle}>Nama Lengkap</label>
          <input style={inputStyle} placeholder="Nama lengkap dengan gelar" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={labelStyle}>Instansi / Dinas</label>
          <select style={{ ...inputStyle, appearance: "none" }} value={form.agency} onChange={e => setForm(f => ({ ...f, agency: e.target.value }))}>
            <option value="">-- Pilih Instansi --</option>
            {AGENCIES.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          {form.agency === "Lainnya" && (
            <input style={{ ...inputStyle, marginTop: 8 }} placeholder="Nama instansi lainnya..." value={form.customAgency} onChange={e => setForm(f => ({ ...f, customAgency: e.target.value }))} />
          )}
        </div>
      </div>

      {/* Role selector */}
      <div>
        <label style={labelStyle}>Role / Jabatan</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {ROLES.map(r => (
            <button key={r.value} onClick={() => setForm(f => ({ ...f, role: r.value }))} type="button"
              style={{ padding: "12px 10px", borderRadius: 10, border: `1px solid ${form.role === r.value ? "#8b5cf6" : "rgba(255,255,255,0.08)"}`, background: form.role === r.value ? "rgba(139,92,246,0.12)" : "transparent", cursor: "pointer", textAlign: "left" as const, transition: "all 0.15s" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: form.role === r.value ? "#8b5cf6" : "rgba(255,255,255,0.7)", marginBottom: 3 }}>{r.label}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", lineHeight: 1.3 }}>{r.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Password fields (create only) */}
      {isCreate && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <label style={labelStyle}>Password</label>
            <div style={{ position: "relative" }}>
              <input type={showPwd ? "text" : "password"} style={{ ...inputStyle, paddingRight: 42 }} placeholder="Min. 6 karakter" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.3)" }}>
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Konfirmasi Password</label>
            <input type="password" style={{ ...inputStyle, borderColor: form.confirmPassword && form.confirmPassword !== form.password ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.1)" }} placeholder="Ulangi password" value={form.confirmPassword} onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))} />
          </div>
        </div>
      )}
    </div>
  );
}
