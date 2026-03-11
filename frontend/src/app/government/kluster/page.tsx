"use client";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { MapPin, Tag, TrendingUp, Layers } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function GovClustersPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"location" | "topic">("location");

  useEffect(() => {
    api.get("/api/government/clusters").then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><div style={{ width: 40, height: 40, border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#8b5cf6", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto" }} /></div>;

  return (
    <div style={{ padding: 32, background: "#0a0a0f", minHeight: "100vh" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: "white", marginBottom: 4 }}>Kluster & Pengelompokan</h1>
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>Pengelompokan laporan berdasarkan lokasi dan topik</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {[{ v: "location", icon: MapPin, label: "Berdasarkan Lokasi" }, { v: "topic", icon: Tag, label: "Berdasarkan Topik" }].map(({ v, icon: Icon, label }) => (
          <button key={v} onClick={() => setView(v as any)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", borderRadius: 10, border: "1px solid", borderColor: view === v ? "#8b5cf6" : "rgba(255,255,255,0.1)", background: view === v ? "rgba(139,92,246,0.15)" : "transparent", color: view === v ? "#8b5cf6" : "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 14, fontWeight: 600, transition: "all 0.15s" }}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {view === "location" ? (
        <div>
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20 }}>Kluster Lokasi-Topik</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={(data?.locationClusters || []).slice(0, 12).map((c: any) => ({ name: `${c.category_name} - ${c.location_province?.slice(0,8)}`, count: Number(c.report_count), color: c.color }))}>
                <XAxis dataKey="name" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={60} />
                <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {(data?.locationClusters || []).map((c: any, i: number) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.color || "#8b5cf6", flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.8)" }}>{c.category_name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 6 }}>
                  <MapPin size={11} />{c.location_province}
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: c.color || "#8b5cf6" }}>{c.report_count}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>laporan</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 24, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "white", marginBottom: 20 }}>Distribusi Per Kategori</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={(data?.topicClusters || []).map((c: any) => ({ name: c.category_name, count: Number(c.count), fill: c.color }))}>
                <XAxis dataKey="name" tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="count" radius={[4,4,0,0]}>
                  {(data?.topicClusters || []).map((c: any, i: number) => (
                    <rect key={i} fill={c.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {(data?.topicClusters || []).map((c: any, i: number) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${c.color}44`, borderRadius: 12, padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: c.color }} />
                  <span style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.8)" }}>{c.category_name}</span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: c.color, marginBottom: 4 }}>{c.count}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>total laporan</div>
                <div style={{ marginTop: 10, height: 4, background: "rgba(255,255,255,0.05)", borderRadius: 9999, overflow: "hidden" }}>
                  <div style={{ height: "100%", background: c.color, width: `${Math.min(100, (Number(c.count) / (data?.topicClusters[0]?.count || 1)) * 100)}%`, borderRadius: 9999 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
