"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import Navbar from "@/components/Navbar";
import PulseDivider from "@/components/PulseDivider";

export default function ChatPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    const { data } = await api.get("/chat/history");
    setMessages(data.messages);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!input.trim()) return;
    const text = input;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text, _id: `tmp-${Date.now()}` }]);
    setSending(true);
    try {
      const { data } = await api.post("/chat/message", { message: text });
      setMessages((m) => [...m, data.reply]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-6 py-10 flex flex-col h-[calc(100vh-80px)]">
        <p className="text-signal tracking-[0.3em] text-xs mb-2">ASK YOUR COACH</p>
        <h1 className="font-display text-4xl mb-2">COACH CHAT</h1>
        <div className="w-40 mb-6"><PulseDivider /></div>

        <div className="flex-1 overflow-y-auto card p-5 space-y-4 mb-4">
          {messages.length === 0 && (
            <p className="text-muted text-sm">Ask about your plan, progress, or how to adjust your workout.</p>
          )}
          {messages.map((m) => {
            const isUser = m.role === "user";
            const isCoach = m.role === "coach";
            return (
              <div key={m._id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? "bg-signal text-graphite"
                      : isCoach
                      ? "bg-emerald-900/40 border border-emerald-500/30"
                      : "bg-graphite border border-white/10"
                  }`}
                >
                  {!isUser && (
                    <p className={`text-xs font-semibold mb-1 ${isCoach ? "text-emerald-400" : "text-pulse"}`}>
                      {isCoach ? "🟢 Coach" : "🤖 AI Coach"}
                    </p>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-3">
          <input
            className="input"
            placeholder="Type a message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button className="btn-primary" onClick={send} disabled={sending}>
            {sending ? "…" : "Send"}
          </button>
        </div>
      </main>
    </>
  );
}
