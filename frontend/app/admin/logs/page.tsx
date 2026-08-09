"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function AdminLogsPage() {
  const [tab, setTab] = useState<"admin" | "ai">("admin");
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    api.get("/admin/logs", { params: { type: tab, page, limit: 50 } })
      .then((r) => { setLogs(r.data.logs); setTotal(r.data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [tab, page]);

  return (
    <div className="p-8">
      <p className="text-signal tracking-widest text-xs mb-2">ADMIN</p>
      <h1 className="font-display text-4xl mb-2">SYSTEM LOGS</h1>
      <div className="w-full h-px bg-white/10 mb-6" />

      <div className="flex gap-3 mb-6">
        <button
          onClick={() => { setTab("admin"); setPage(1); }}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors ${tab === "admin" ? "bg-signal text-graphite" : "border border-white/20 text-muted hover:text-bone"}`}
        >
          🛡 Admin Audit Log
        </button>
        <button
          onClick={() => { setTab("ai"); setPage(1); }}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors ${tab === "ai" ? "bg-signal text-graphite" : "border border-white/20 text-muted hover:text-bone"}`}
        >
          🤖 AI Execution Log
        </button>
        <span className="text-muted text-sm self-center">{total} entries</span>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="p-6 text-muted">Loading…</p>
        ) : logs.length === 0 ? (
          <p className="p-6 text-muted">No logs yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10">
              <tr className="text-muted text-xs">
                {tab === "admin" ? (
                  <>
                    <th className="text-left p-4">Time</th>
                    <th className="text-left p-4">Admin</th>
                    <th className="text-left p-4">Action</th>
                    <th className="text-left p-4">Target</th>
                    <th className="text-left p-4">Details</th>
                  </>
                ) : (
                  <>
                    <th className="text-left p-4">Time</th>
                    <th className="text-left p-4">User</th>
                    <th className="text-left p-4">Type</th>
                    <th className="text-left p-4">Status</th>
                    <th className="text-left p-4">Latency</th>
                    <th className="text-left p-4">Prompt Len</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id} className="border-b border-white/5 hover:bg-white/3 text-xs">
                  {tab === "admin" ? (
                    <>
                      <td className="p-4 text-muted">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="p-4">{l.admin?.name || "—"}</td>
                      <td className="p-4 text-signal font-mono">{l.action}</td>
                      <td className="p-4 text-muted">{l.target}</td>
                      <td className="p-4 text-muted font-mono">{JSON.stringify(l.details).slice(0, 60)}</td>
                    </>
                  ) : (
                    <>
                      <td className="p-4 text-muted">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="p-4">{l.user?.name || "Unknown"}</td>
                      <td className="p-4 capitalize text-pulse">{l.type}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${l.status === "success" ? "bg-pulse/20 text-pulse" : "bg-signal/20 text-signal"}`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="p-4 text-muted">{l.latencyMs ? `${l.latencyMs}ms` : "—"}</td>
                      <td className="p-4 text-muted">{l.promptLength || "—"}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="p-4 flex gap-3">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary text-xs py-1.5 px-4 disabled:opacity-40">← Prev</button>
          <button onClick={() => setPage(p => p + 1)} className="btn-secondary text-xs py-1.5 px-4">Next →</button>
        </div>
      </div>
    </div>
  );
}
