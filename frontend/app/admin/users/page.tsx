"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/api";

/* ─── Types ─────────────────────────────────────────────── */
type User = {
  _id: string;
  name: string;
  email: string;
  role: string;
  isBanned: boolean;
  goal: string | null;
  fitnessScore: number;
  onboardingComplete: boolean;
  createdAt: string;
  dietaryPreference?: string;
  workoutLocation?: string;
  streaks?: { current: number; longest: number };
};

type ChatMsg = {
  _id: string;
  role: "user" | "assistant" | "coach";
  content: string;
  createdAt: string;
  isFlagged?: boolean;
  coachId?: { name: string; email: string } | null;
};

type UserDetail = {
  user: User;
  plans: any[];
  recentLogs: any[];
  progress: any[];
  chatCount: number;
};

type Tab = "overview" | "chat" | "plans";

/* ─── Helpers ────────────────────────────────────────────── */
function avatar(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function goalLabel(g: string | null) {
  if (!g) return "—";
  return g.replace(/_/g, " ");
}

function roleBadge(role: ChatMsg["role"]) {
  if (role === "user") return { label: "User", color: "text-signal", dot: "bg-signal" };
  if (role === "coach") return { label: "Coach", color: "text-emerald-400", dot: "bg-emerald-400" };
  return { label: "AI", color: "text-pulse", dot: "bg-pulse" };
}

/* ─── Sub-components ─────────────────────────────────────── */
function StatPill({ value, label, color = "text-pulse" }: { value: string | number; label: string; color?: string }) {
  return (
    <div className="flex flex-col items-center bg-graphite border border-white/5 rounded-2xl px-4 py-3.5 min-w-[85px] shadow-lg shadow-black/20 hover:border-white/10 transition-colors">
      <span className={`text-2xl font-bold font-display tracking-tight ${color}`}>{value}</span>
      <span className="text-muted text-[10px] uppercase font-semibold tracking-wider mt-1">{label}</span>
    </div>
  );
}

function ChatBubble({ m }: { m: ChatMsg }) {
  const isUser = m.role === "user";
  const badge = roleBadge(m.role);
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} group`}>
      <div
        className={`relative max-w-[78%] rounded-3xl px-5 py-3.5 text-sm border transition-all shadow-md ${
          isUser
            ? "bg-gradient-to-br from-signal/20 to-signal/5 border-signal/30 rounded-tr-sm"
            : m.role === "coach"
            ? "bg-gradient-to-br from-emerald-950/40 to-emerald-900/10 border-emerald-500/30 rounded-tl-sm"
            : "bg-gradient-to-br from-graphite2 to-graphite border-white/10 rounded-tl-sm"
        } ${m.isFlagged ? "ring-1 ring-signal/60" : ""}`}
      >
        {!isUser && (
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${badge.color}`}>
              {badge.label}
              {m.role === "coach" && m.coachId && (
                <span className="text-muted font-medium normal-case tracking-normal ml-1">· {m.coachId.name}</span>
              )}
            </span>
            {m.isFlagged && <span className="ml-auto text-signal text-[10px] font-semibold">FLAGGED</span>}
          </div>
        )}
        <p className="leading-relaxed text-bone/90 font-medium">{m.content}</p>
        <p className="text-muted text-[9px] mt-2 opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider font-semibold">
          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────── */
export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [bannedFilter, setBannedFilter] = useState("");
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (bannedFilter) params.banned = bannedFilter;
      const { data } = await api.get("/admin/users", { params });
      setUsers(data.users);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, search, bannedFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function selectUser(id: string) {
    setDetailLoading(true);
    setSelectedUser(null);
    setChatMsgs([]);
    setActionMsg("");
    setActiveTab("overview");
    try {
      const { data } = await api.get(`/admin/users/${id}`);
      setSelectedUser(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  }

  async function loadChat(userId: string) {
    setChatLoading(true);
    try {
      const { data } = await api.get(`/admin/coach/chat/${userId}`);
      setChatMsgs(data.messages);
    } catch (err) {
      console.error(err);
    } finally {
      setChatLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === "chat" && selectedUser) {
      loadChat(selectedUser.user._id);
    }
  }, [activeTab, selectedUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMsgs]);

  async function toggleBan() {
    if (!selectedUser) return;
    try {
      await api.put(`/admin/users/${selectedUser.user._id}/ban`, {
        ban: !selectedUser.user.isBanned,
        reason: banReason,
      });
      setBanReason("");
      setActionMsg(selectedUser.user.isBanned ? "Account unbanned successfully" : "Account locked successfully");
      fetchUsers();
      selectUser(selectedUser.user._id);
    } catch (err: any) {
      setActionMsg(err?.response?.data?.message || "Action failed");
    }
  }

  async function sendReply() {
    if (!reply.trim() || !selectedUser) return;
    const text = reply.trim();
    setReply("");
    setSending(true);
    try {
      const { data } = await api.post(`/admin/coach/reply/${selectedUser.user._id}`, { content: text });
      setChatMsgs((m) => [...m, data.message]);
    } catch (err: any) {
      setActionMsg(err?.response?.data?.message || "Reply failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-graphite text-bone">
      {/* ── LEFT PANEL ── */}
      <aside className="w-[320px] xl:w-[360px] shrink-0 flex flex-col border-r border-white/5 bg-graphite/40">
        <div className="p-6 border-b border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-signal text-[10px] tracking-[0.3em] font-extrabold uppercase mb-1">Coach Hub</p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">Client Roster</h1>
            </div>
            <span className="bg-white/5 border border-white/10 text-muted hover:text-signal text-[11px] font-bold px-3 py-1 rounded-full shadow-inner transition-colors">
              {total} Clients
            </span>
          </div>

          <div className="space-y-2">
            <input
              className="input text-sm bg-black/40 border-white/5 focus:border-signal/40 rounded-xl transition-all"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />

            <select
              className="input text-sm bg-black/40 border-white/5 rounded-xl transition-all"
              value={bannedFilter}
              onChange={(e) => { setBannedFilter(e.target.value); setPage(1); }}
            >
              <option value="">Status: All Clients</option>
              <option value="false">Active Only</option>
              <option value="true">Banned Only</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
          {loading ? (
            <div className="space-y-2.5 p-1">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-[76px] rounded-2xl bg-white/5 border border-white/5 animate-pulse" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted gap-2 text-center p-6">
              <p className="text-sm font-semibold tracking-wide uppercase">No clients found</p>
              <p className="text-xs text-muted/60">Try expanding your search query.</p>
            </div>
          ) : (
            users.map((u) => {
              const active = selectedUser?.user._id === u._id;
              return (
                <button
                  key={u._id}
                  onClick={() => selectUser(u._id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-signal/15 to-signal/5 border-signal/30 shadow-lg shadow-signal/5 translate-x-1"
                      : "bg-white/[0.02] hover:bg-white/[0.05] border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-sm font-bold tracking-tight shadow-md transition-all ${
                        u.isBanned
                          ? "bg-signal/20 text-signal border border-signal/30"
                          : active
                          ? "bg-signal text-graphite font-extrabold"
                          : "bg-white/5 border border-white/10 text-white"
                      }`}
                    >
                      {avatar(u.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-sm text-white/90 truncate">{u.name}</p>
                        {u.isBanned && (
                          <span className="text-[9px] uppercase tracking-widest font-extrabold bg-signal/20 text-signal px-2 py-0.5 rounded border border-signal/30 shrink-0">
                            LOCKED
                          </span>
                        )}
                      </div>
                      <p className="text-muted/80 text-xs truncate mt-0.5">{u.email}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-pulse text-[10px] font-bold tracking-wide uppercase bg-pulse/10 border border-pulse/20 px-1.5 py-0.5 rounded">
                          Score: {u.fitnessScore}
                        </span>
                        {u.goal && (
                          <span className="text-muted/60 text-[10px] uppercase font-bold tracking-wider truncate">
                            {goalLabel(u.goal)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-white/5 flex items-center justify-between bg-black/20">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="text-xs font-bold text-muted hover:text-white disabled:opacity-20 transition-all px-3 py-1.5 rounded-lg border border-transparent hover:border-white/5 bg-white/[0.02]"
          >
            ← Previous
          </button>
          <span className="text-muted text-xs font-bold uppercase tracking-widest">Page {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            className="text-xs font-bold text-muted hover:text-white transition-all px-3 py-1.5 rounded-lg border border-transparent hover:border-white/5 bg-white/[0.02]"
          >
            Next →
          </button>
        </div>
      </aside>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-graphite2 to-graphite">
        {!selectedUser && !detailLoading && (
          <div className="flex-1 flex flex-col items-center justify-center text-muted gap-4 p-8 text-center">
            <h2 className="font-display text-xl text-white font-bold tracking-wide uppercase">Select a Client</h2>
            <p className="text-xs text-muted/70 leading-relaxed max-w-sm">
              Choose an athlete from the left client list to review metrics, inspect daily logs, customize plans, and message them directly.
            </p>
          </div>
        )}

        {detailLoading && (
          <div className="flex-1 flex flex-col p-8 gap-6 animate-pulse">
            <div className="h-28 rounded-2xl bg-white/5 border border-white/5" />
            <div className="grid grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/5" />)}
            </div>
            <div className="flex-1 rounded-2xl bg-white/5 border border-white/5" />
          </div>
        )}

        {selectedUser && !detailLoading && (
          <>
            {/* Header */}
            <div className="px-8 py-6 border-b border-white/5 bg-black/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-signal/40 via-signal/20 to-pulse/10 border border-signal/30 flex items-center justify-center font-display text-2xl font-bold text-white shadow-lg">
                  {avatar(selectedUser.user.name)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-display text-3xl font-bold tracking-tight text-white">{selectedUser.user.name}</h2>
                    <span
                      className={`text-[9px] tracking-widest font-extrabold px-2.5 py-1 rounded border ${
                        selectedUser.user.isBanned
                          ? "bg-signal/20 text-signal border-signal/30"
                          : "bg-pulse/10 text-pulse border-pulse/30"
                      }`}
                    >
                      {selectedUser.user.isBanned ? "LOCKED" : "ACTIVE"}
                    </span>
                  </div>
                  <p className="text-muted/80 text-sm font-medium">{selectedUser.user.email}</p>
                  <div className="flex items-center gap-3.5 mt-2 text-xs text-muted/60 font-semibold flex-wrap">
                    <span>Joined {new Date(selectedUser.user.createdAt).toLocaleDateString()}</span>
                    {selectedUser.user.goal && <span className="text-pulse/80">Goal: {goalLabel(selectedUser.user.goal)}</span>}
                    {selectedUser.user.workoutLocation && <span className="capitalize">Location: {selectedUser.user.workoutLocation}</span>}
                    {selectedUser.user.dietaryPreference && selectedUser.user.dietaryPreference !== "none" && (
                      <span className="capitalize">Diet: {selectedUser.user.dietaryPreference}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <StatPill value={selectedUser.user.fitnessScore} label="Score" color="text-pulse" />
                <StatPill value={selectedUser.user.streaks?.current || 0} label="Streak" color="text-signal" />
                <StatPill value={selectedUser.chatCount} label="Chats" color="text-white" />
                <StatPill value={selectedUser.plans.length} label="Plans" color="text-white" />
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 px-8 py-3 border-b border-white/5 bg-black/10">
              {(["overview", "chat", "plans"] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                    activeTab === t
                      ? "bg-signal text-graphite border-signal shadow-md shadow-signal/15"
                      : "text-muted hover:text-white border-transparent bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                >
                  {t === "overview" && "Stats"}
                  {t === "chat" && "Messaging"}
                  {t === "plans" && "Plans"}
                </button>
              ))}
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === "overview" && (
                <div className="p-8 space-y-8 max-w-4xl">
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Daily logs tracker</h3>
                    {selectedUser.recentLogs.length === 0 ? (
                      <div className="p-6 border border-white/5 rounded-2xl bg-white/[0.01] text-muted text-sm">
                        No activity metrics logged by user yet.
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-white/5 bg-black/20 overflow-hidden shadow-xl">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-muted border-b border-white/5 bg-white/[0.02]">
                              <th className="text-left px-5 py-3 text-xs uppercase tracking-wider font-bold">Date</th>
                              <th className="text-left px-5 py-3 text-xs uppercase tracking-wider font-bold">Meals logged</th>
                              <th className="text-left px-5 py-3 text-xs uppercase tracking-wider font-bold">Water intake</th>
                              <th className="text-left px-5 py-3 text-xs uppercase tracking-wider font-bold">Workout state</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {selectedUser.recentLogs.slice(0, 8).map((l: any) => (
                              <tr key={l._id} className="hover:bg-white/[0.02] transition-colors">
                                <td className="px-5 py-3.5 text-muted font-medium">{l.date}</td>
                                <td className="px-5 py-3.5 font-semibold text-white/90">{l.mealsLogged ?? "—"} meals</td>
                                <td className="px-5 py-3.5 font-semibold text-pulse">{l.waterLiters ? `${l.waterLiters} Liters` : "—"}</td>
                                <td className="px-5 py-3.5">
                                  <span className={`text-xs px-2.5 py-1 font-bold rounded-lg border ${
                                    l.workoutDone 
                                      ? "bg-pulse/10 text-pulse border-pulse/20" 
                                      : "bg-white/5 text-muted border-transparent"
                                  }`}>
                                    {l.workoutDone ? "COMPLETED" : "SKIPPED"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {selectedUser.progress.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Weekly Progress snaps</h3>
                      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {selectedUser.progress.slice(0, 6).map((p: any) => (
                          <div key={p._id} className="bg-black/10 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-colors shadow-lg">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-muted text-[10px] font-bold uppercase tracking-wider">Metric Snapshot</span>
                              {p.weightKg && (
                                <span className="text-sm font-extrabold text-white bg-white/5 px-2.5 py-1 rounded-lg">
                                  Weight: {p.weightKg} kg
                                </span>
                              )}
                            </div>
                            <p className="text-muted text-xs font-medium line-clamp-3 leading-relaxed mt-2">{p.notes}</p>
                            <div className="text-[10px] text-muted/40 font-bold uppercase tracking-wider border-t border-white/5 pt-3.5 mt-3">
                              Week: {p.weekOf?.slice(0, 10)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Account Security Actions</h3>
                    <div className="bg-black/20 border border-white/5 rounded-2xl p-6 space-y-4">
                      {actionMsg && (
                        <div className="p-3 border border-pulse/20 bg-pulse/5 text-pulse text-xs rounded-xl font-bold">
                          {actionMsg}
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted/80 uppercase tracking-wide">Action justification notes</label>
                        <input
                          className="input text-sm bg-black/40 border-white/5 rounded-xl placeholder:text-muted/40"
                          placeholder="Reason for locking/unlocking athlete access…"
                          value={banReason}
                          onChange={(e) => setBanReason(e.target.value)}
                        />
                      </div>
                      <button
                        onClick={toggleBan}
                        className={`w-full rounded-xl py-3 text-xs font-extrabold uppercase tracking-widest transition-all border ${
                          selectedUser.user.isBanned
                            ? "bg-pulse/10 text-pulse hover:bg-pulse border-pulse/25 hover:border-pulse"
                            : "bg-signal/10 text-signal hover:bg-signal border-signal/25 hover:border-signal"
                        }`}
                      >
                        {selectedUser.user.isBanned ? "Unlock Access" : "Lock Access"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "chat" && (
                <div className="flex flex-col h-full bg-black/10">
                  <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
                    {chatLoading ? (
                      <div className="space-y-4">
                        {[...Array(4)].map((_, i) => (
                          <div
                            key={i}
                            className={`h-[72px] rounded-3xl animate-pulse bg-white/5 border border-white/5 ${i % 2 === 0 ? "ml-auto w-2/3" : "w-2/3"}`}
                          />
                        ))}
                      </div>
                    ) : chatMsgs.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-64 text-muted gap-2 py-20 text-center">
                        <h4 className="text-sm font-bold uppercase tracking-wider">No conversations</h4>
                        <p className="text-xs text-muted/60 max-w-xs leading-relaxed">
                          This user has not sent any chat queries. You can send a message first to establish coaching contact.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-4 py-3">
                          <div className="flex-1 h-px bg-white/5" />
                          <span className="text-muted/60 text-[10px] font-bold uppercase tracking-widest">{chatMsgs.length} messages loaded</span>
                          <div className="flex-1 h-px bg-white/5" />
                        </div>
                        <div className="space-y-4">
                          {chatMsgs.map((m) => <ChatBubble key={m._id} m={m} />)}
                        </div>
                      </>
                    )}
                    <div ref={bottomRef} />
                  </div>

                  <div className="p-6 border-t border-white/5 bg-black/20">
                    <div className="flex gap-4 items-end max-w-4xl mx-auto">
                      <div className="flex-1 relative">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Coaching Channel</span>
                        </div>
                        <textarea
                          className="input resize-none text-sm bg-black/40 border-white/5 focus:border-emerald-500/40 rounded-2xl p-4 placeholder:text-muted/30"
                          rows={3}
                          placeholder={`Instruct client ${selectedUser.user.name}…`}
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              sendReply();
                            }
                          }}
                        />
                      </div>
                      <button
                        onClick={sendReply}
                        disabled={sending || !reply.trim()}
                        className="btn-primary shrink-0 px-6 py-4 text-xs uppercase tracking-widest font-extrabold disabled:opacity-20"
                      >
                        {sending ? "Sending" : "Submit"}
                      </button>
                    </div>
                    <div className="text-muted/50 text-[10px] uppercase font-bold tracking-wider mt-2.5 max-w-4xl mx-auto flex justify-between">
                      <span>Enter to send · Shift+Enter for new line</span>
                      <span>End-to-End Coaching Session</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "plans" && (
                <div className="p-8 space-y-6 max-w-4xl">
                  {selectedUser.plans.length === 0 ? (
                    <div className="p-6 border border-white/5 rounded-2xl bg-white/[0.01] text-muted text-sm">
                      No dietary or workout schedules established.
                    </div>
                  ) : (
                    selectedUser.plans.map((plan: any) => (
                      <div key={plan._id} className="bg-black/10 border border-white/5 rounded-2xl p-6 shadow-xl space-y-5 hover:border-white/10 transition-colors">
                        <div className="flex items-center justify-between border-b border-white/5 pb-4">
                          <div>
                            <p className="font-extrabold text-lg text-white capitalize">{plan.type} Plan</p>
                            <p className="text-muted/60 text-xs font-semibold uppercase tracking-wider mt-1">
                              Goal: {plan.goal?.replace(/_/g, " ")} · Source: {plan.source}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {plan.active && (
                              <span className="text-[10px] font-bold uppercase tracking-widest bg-pulse/15 text-pulse border border-pulse/25 px-2.5 py-1 rounded">
                                ACTIVE
                              </span>
                            )}
                            {plan.isCustom && (
                              <span className="text-[10px] font-bold uppercase tracking-widest bg-signal/15 text-signal border border-signal/25 px-2.5 py-1 rounded">
                                CUSTOM
                              </span>
                            )}
                            {plan.isFlagged && (
                              <span className="text-[10px] font-bold uppercase tracking-widest bg-yellow-500/15 text-yellow-400 border border-yellow-500/25 px-2.5 py-1 rounded">
                                FLAG
                              </span>
                            )}
                          </div>
                        </div>

                        {plan.diet && (
                          <div className="space-y-3">
                            <p className="text-xs text-pulse font-bold uppercase tracking-wider">Nutrition Outline</p>
                            {typeof plan.diet === "object" ? (
                              <div className="bg-black/20 border border-white/5 rounded-xl p-5 space-y-4">
                                {plan.diet.dailyCalories && (
                                  <p className="text-sm font-bold text-pulse">
                                    {plan.diet.dailyCalories} kcal/day · Protein {plan.diet.macros?.proteinG}g · Carbs {plan.diet.macros?.carbsG}g · Fat {plan.diet.macros?.fatG}g
                                  </p>
                                )}
                                <div className="grid md:grid-cols-2 gap-3">
                                  {plan.diet.meals?.map((m: any, idx: number) => (
                                    <div key={idx} className="bg-graphite p-4 rounded-lg border border-white/5">
                                      <p className="font-semibold text-sm text-bone">{m.name} — <span className="text-pulse">{m.calories} kcal</span></p>
                                      <p className="text-muted text-xs mt-1">{Array.isArray(m.items) ? m.items.join(", ") : m.items}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm text-bone/90 leading-relaxed bg-black/20 p-5 border border-white/5 rounded-xl whitespace-pre-wrap">{plan.diet}</p>
                            )}
                          </div>
                        )}

                        {plan.workout && (
                          <div className="space-y-3">
                            <p className="text-xs text-signal font-bold uppercase tracking-wider">Workout Regimen</p>
                            {typeof plan.workout === "object" ? (
                              <div className="grid md:grid-cols-2 gap-4">
                                {plan.workout.weeklySplit?.map((d: any, idx: number) => (
                                  <div key={idx} className="bg-black/20 border border-white/5 rounded-xl p-4">
                                    <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/5">
                                      <span className="font-bold text-sm text-signal uppercase">{d.day}</span>
                                      <span className="text-xs text-muted font-semibold">{d.focus}</span>
                                    </div>
                                    {d.exercises?.length > 0 ? (
                                      <div className="space-y-1.5">
                                        {d.exercises.map((ex: any, exIdx: number) => (
                                          <div key={exIdx} className="flex justify-between text-xs text-bone">
                                            <span>{ex.name}</span>
                                            <span className="text-pulse font-semibold">{ex.sets}×{ex.reps}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-muted text-xs italic">Rest / Recovery</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-bone/90 leading-relaxed bg-black/20 p-5 border border-white/5 rounded-xl whitespace-pre-wrap">{plan.workout}</p>
                            )}
                          </div>
                        )}

                        <div className="text-[10px] text-muted/40 uppercase font-bold tracking-wider pt-2 flex justify-between">
                          <span>Created: {new Date(plan.createdAt).toLocaleString()}</span>
                          <span>Fitness Coach Engine</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
