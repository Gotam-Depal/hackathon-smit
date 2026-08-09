"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000";

export default function AdminModerationPage() {
  const [tab, setTab] = useState<"images" | "chat">("images");

  // Images
  const [images, setImages] = useState<any[]>([]);
  const [imagesLoading, setImagesLoading] = useState(true);
  const [imageDeleteMsg, setImageDeleteMsg] = useState("");

  // Chat
  const [chatMsgs, setChatMsgs] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatFlaggedOnly, setChatFlaggedOnly] = useState(false);
  const [chatMsg, setChatMsg] = useState("");

  useEffect(() => {
    fetchImages();
  }, []);

  useEffect(() => {
    if (tab === "chat") fetchChat();
  }, [tab, chatFlaggedOnly]);

  async function fetchImages() {
    setImagesLoading(true);
    try {
      const { data } = await api.get("/admin/moderation/images");
      setImages(data.entries);
    } catch (err) { console.error(err); }
    finally { setImagesLoading(false); }
  }

  async function deletePhotos(entryId: string) {
    try {
      await api.delete(`/admin/moderation/images/${entryId}`);
      setImageDeleteMsg("Photos deleted.");
      fetchImages();
    } catch (err: any) {
      setImageDeleteMsg(err?.response?.data?.message || "Failed");
    }
  }

  async function fetchChat() {
    setChatLoading(true);
    try {
      const params: any = { limit: 100 };
      if (chatFlaggedOnly) params.flagged = "true";
      const { data } = await api.get("/admin/moderation/chat", { params });
      setChatMsgs(data.messages);
    } catch (err) { console.error(err); }
    finally { setChatLoading(false); }
  }

  async function flagChat(msgId: string, flag: boolean) {
    try {
      await api.put(`/admin/moderation/chat/${msgId}/flag`, { flag, reason: "Admin review" });
      setChatMsg(`Message ${flag ? "flagged" : "unflagged"}`);
      fetchChat();
    } catch (err: any) {
      setChatMsg(err?.response?.data?.message || "Failed");
    }
  }

  return (
    <div className="p-8">
      <p className="text-signal tracking-widest text-xs mb-2">ADMIN</p>
      <h1 className="font-display text-4xl mb-2">MODERATION CENTER</h1>
      <div className="w-full h-px bg-white/10 mb-6" />

      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setTab("images")}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors ${tab === "images" ? "bg-signal text-graphite" : "border border-white/20 text-muted hover:text-bone"}`}
        >
          User Photos
        </button>
        <button
          onClick={() => setTab("chat")}
          className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors ${tab === "chat" ? "bg-signal text-graphite" : "border border-white/20 text-muted hover:text-bone"}`}
        >
          Chat Log
        </button>
      </div>

      {imageDeleteMsg && <p className="text-sm mb-4">{imageDeleteMsg}</p>}

      {/* Images Tab */}
      {tab === "images" && (
        <div>
          {imagesLoading ? (
            <p className="text-muted">Loading photos…</p>
          ) : images.length === 0 ? (
            <p className="text-muted">No weekly progress photos found.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {images.map((entry) => (
                <div key={entry._id} className="card p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-semibold text-sm">{entry.user?.name}</p>
                      <p className="text-muted text-xs">{entry.user?.email}</p>
                      <p className="text-muted text-xs">Week of {entry.weekOf}</p>
                    </div>
                    <button
                      onClick={() => deletePhotos(entry._id)}
                      className="text-xs bg-signal/20 text-signal px-3 py-1.5 rounded-lg hover:bg-signal/30"
                    >
                      Delete Photos
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(["front", "back", "left", "right"] as const).map((k) =>
                      entry.photoUrls?.[k] ? (
                        <div key={k} className="relative">
                          <img
                            src={`${API_URL}${entry.photoUrls[k]}`}
                            alt={k}
                            className="w-full h-28 object-cover rounded-lg"
                          />
                          <span className="absolute bottom-1 left-1 text-xs bg-black/60 text-white px-1.5 py-0.5 rounded capitalize">{k}</span>
                        </div>
                      ) : null
                    )}
                  </div>
                  {entry.weightKg && <p className="text-muted text-xs mt-2">Weight: {entry.weightKg} kg</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Chat Tab */}
      {tab === "chat" && (
        <div>
          <div className="flex gap-3 mb-4">
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={chatFlaggedOnly}
                onChange={(e) => setChatFlaggedOnly(e.target.checked)}
              />
              Show flagged only
            </label>
            {chatMsg && <span className="text-sm">{chatMsg}</span>}
          </div>
          {chatLoading ? (
            <p className="text-muted">Loading chat…</p>
          ) : chatMsgs.length === 0 ? (
            <p className="text-muted">No messages.</p>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto card p-4">
              {chatMsgs.map((m) => (
                <div key={m._id} className={`flex gap-3 items-start p-3 rounded-lg ${m.isFlagged ? "bg-signal/10 border border-signal/30" : "bg-white/3"}`}>
                  <div className="flex-1">
                    <p className="text-xs text-muted mb-1">
                      <span className={m.role === "user" ? "text-signal" : "text-pulse"}>{m.role === "user" ? "User" : "AI"}</span>
                      {" — "}{m.user?.name} ({m.user?.email})
                      {" — "}{new Date(m.createdAt).toLocaleString()}
                      {m.isFlagged && <span className="ml-2 text-signal font-semibold">[Flagged: {m.flagReason}]</span>}
                    </p>
                    <p className="text-sm">{m.content}</p>
                  </div>
                  <button
                    onClick={() => flagChat(m._id, !m.isFlagged)}
                    className={`text-xs px-2 py-1 rounded shrink-0 ${m.isFlagged ? "bg-pulse/20 text-pulse" : "bg-signal/20 text-signal"}`}
                  >
                    {m.isFlagged ? "Unflag" : "Flag"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
