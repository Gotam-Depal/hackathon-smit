"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";

type InboxUser = {
  _id: string;
  lastMessage: string;
  lastRole: string;
  lastAt: string;
  totalMessages: number;
  hasUnread: boolean;
  user: { _id: string; name: string; email: string };
};

type ChatMsg = {
  _id: string;
  role: "user" | "assistant" | "coach";
  content: string;
  createdAt: string;
  coachId?: { name: string; email: string } | null;
};

type SelectedUser = {
  _id: string;
  name: string;
  email: string;
  goal?: string;
};

function roleMeta(role: ChatMsg["role"]) {
  if (role === "user") return { label: "User", bg: "bg-signal/15 border-signal/30", text: "text-signal", align: "justify-end" };
  if (role === "coach") return { label: "Coach", bg: "bg-emerald-900/40 border-emerald-500/30", text: "text-emerald-400", align: "justify-start" };
  return { label: "AI", bg: "bg-graphite border-white/10", text: "text-pulse", align: "justify-start" };
}

export default function CoachInboxPage() {
  const [inboxUsers, setInboxUsers] = useState<InboxUser[]>([]);
  const [search, setSearch] = useState("");
  const [inboxLoading, setInboxLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState<SelectedUser | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);

  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadInbox();
  }, []);

  async function loadInbox(q?: string) {
    setInboxLoading(true);
    try {
      const params: any = {};
      if (q) params.search = q;
      const { data } = await api.get("/admin/coach/users", { params });
      setInboxUsers(data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setInboxLoading(false);
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openThread(item: InboxUser) {
    setSelectedUser(item.user as any);
    setMessages([]);
    setReply("");
    setReplyError("");
    setThreadLoading(true);
    try {
      const { data } = await api.get(`/admin/coach/chat/${item.user._id}`);
      setSelectedUser(data.user);
      setMessages(data.messages);
    } catch (err) {
      console.error(err);
    } finally {
      setThreadLoading(false);
    }
  }

  async function sendReply() {
    if (!reply.trim() || !selectedUser) return;
    const text = reply.trim();
    setReply("");
    setReplyError("");
    setSending(true);
    try {
      const { data } = await api.post(`/admin/coach/reply/${selectedUser._id}`, { content: text });
      setMessages((m) => [...m, data.message]);
      loadInbox(search || undefined);
    } catch (err: any) {
      setReplyError(err?.response?.data?.message || "Failed to send reply.");
    } finally {
      setSending(false);
    }
  }

  const filteredUsers = inboxUsers.filter((u) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return u.user.name.toLowerCase().includes(s) || u.user.email.toLowerCase().includes(s);
  });

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left Panel: Inbox list */}
      <aside className="w-80 shrink-0 border-r border-white/8 flex flex-col bg-graphite2">
        <div className="p-5 border-b border-white/8">
          <p className="text-signal tracking-widest text-xs mb-1">ADMIN</p>
          <h1 className="font-display text-2xl mb-3">COACH INBOX</h1>
          <input
            className="input text-sm"
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {inboxLoading ? (
            <p className="text-muted text-sm p-5">Loading…</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-muted text-sm p-5">No chat conversations yet.</p>
          ) : (
            filteredUsers.map((item) => {
              const isActive = selectedUser?._id === item.user._id;
              return (
                <button
                  key={item._id}
                  onClick={() => openThread(item)}
                  className={`w-full text-left px-5 py-4 transition-colors hover:bg-white/5 ${
                    isActive ? "bg-signal/10 border-l-2 border-signal" : ""
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-semibold text-sm truncate max-w-[160px]">{item.user.name}</p>
                    <span className="text-muted text-xs shrink-0">
                      {new Date(item.lastAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-muted text-xs truncate">{item.user.email}</p>
                  <p className="text-xs mt-1 truncate opacity-60">
                    <span
                      className={
                        item.lastRole === "user"
                          ? "text-signal"
                          : item.lastRole === "coach"
                          ? "text-emerald-400"
                          : "text-pulse"
                      }
                    >
                      {item.lastRole === "user" ? "User" : item.lastRole === "coach" ? "Coach" : "AI"}:
                    </span>{" "}
                    {item.lastMessage}
                  </p>
                  <p className="text-muted text-xs mt-1">{item.totalMessages} messages</p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Panel: Thread + Reply */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selectedUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted gap-3">
            <p className="text-lg font-display">SELECT A USER TO START COACHING</p>
            <p className="text-sm">Pick a conversation from the left panel.</p>
          </div>
        ) : (
          <>
            {/* Thread header */}
            <div className="px-6 py-4 border-b border-white/8 flex items-center gap-4 bg-graphite2">
              <div className="w-10 h-10 rounded-full bg-signal/20 flex items-center justify-center font-display text-signal text-lg shrink-0">
                {selectedUser.name[0].toUpperCase()}
              </div>
              <div>
                <p className="font-semibold">{selectedUser.name}</p>
                <p className="text-muted text-xs">{selectedUser.email}</p>
              </div>
              {selectedUser.goal && (
                <span className="ml-auto text-xs bg-white/5 border border-white/10 px-3 py-1 rounded-full text-muted capitalize">
                  Goal: {selectedUser.goal.replace("_", " ")}
                </span>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {threadLoading ? (
                <p className="text-muted text-sm">Loading conversation…</p>
              ) : messages.length === 0 ? (
                <p className="text-muted text-sm">No messages yet.</p>
              ) : (
                messages.map((m) => {
                  const meta = roleMeta(m.role);
                  return (
                    <div key={m._id} className={`flex ${meta.align}`}>
                      <div className={`max-w-[72%] rounded-2xl px-4 py-3 text-sm border ${meta.bg}`}>
                        <p className={`text-xs font-semibold mb-1 ${meta.text}`}>
                          {meta.label}
                          {m.role === "coach" && m.coachId && (
                            <span className="text-muted font-normal ml-1">({m.coachId.name})</span>
                          )}
                        </p>
                        <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                        <p className="text-muted text-xs mt-1 opacity-60">
                          {new Date(m.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Reply box */}
            <div className="p-4 border-t border-white/8 bg-graphite2">
              {replyError && <p className="text-signal text-xs mb-2">{replyError}</p>}
              <div className="flex gap-3 items-end">
                <textarea
                  className="input flex-1 resize-none text-sm"
                  rows={3}
                  placeholder={`Reply to ${selectedUser.name} as Coach…`}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendReply();
                    }
                  }}
                />
                <button
                  onClick={sendReply}
                  disabled={sending || !reply.trim()}
                  className="btn-primary shrink-0 px-6 py-3 disabled:opacity-40"
                >
                  {sending ? "Sending…" : "Send Reply"}
                </button>
              </div>
              <p className="text-muted text-xs mt-2">Press Enter to send · Shift+Enter for new line</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
