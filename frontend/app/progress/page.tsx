"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import Navbar from "@/components/Navbar";
import PulseDivider from "@/components/PulseDivider";

type ImgKey = "front" | "back" | "left" | "right";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000";

export default function ProgressPage() {
  const [files, setFiles] = useState<Record<ImgKey, File | null>>({
    front: null, back: null, left: null, right: null,
  });
  const [weightKg, setWeightKg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [entries, setEntries] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [compareA, setCompareA] = useState<number | null>(null);
  const [compareB, setCompareB] = useState<number | null>(null);
  const [compareKey, setCompareKey] = useState<ImgKey>("front");

  async function load() {
    const { data } = await api.get("/progress/history");
    setEntries(data.entries);
  }

  useEffect(() => { load(); }, []);

  async function submit() {
    setSubmitting(true);
    setError("");
    setSuccessMsg("");
    try {
      const formData = new FormData();
      if (weightKg) formData.append("weightKg", weightKg);
      (Object.keys(files) as ImgKey[]).forEach((key) => {
        if (files[key]) formData.append(key, files[key] as File);
      });
      await api.post("/progress/weekly", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFiles({ front: null, back: null, left: null, right: null });
      setWeightKg("");
      setSuccessMsg("✅ Progress check-in saved with AI insight!");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to submit progress");
    } finally {
      setSubmitting(false);
    }
  }

  const entryA = compareA !== null ? entries[compareA] : null;
  const entryB = compareB !== null ? entries[compareB] : null;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-6 py-10">
        <p className="text-signal tracking-[0.3em] text-xs mb-2">WEEKLY CHECK-IN</p>
        <h1 className="font-display text-4xl mb-2">PROGRESS</h1>
        <div className="w-40 mb-8"><PulseDivider /></div>

        {/* Upload Form */}
        <div className="card p-6 mb-10 space-y-4">
          <h2 className="font-display text-2xl mb-2">THIS WEEK'S CHECK-IN</h2>
          <div className="grid grid-cols-2 gap-4">
            {(["front", "back", "left", "right"] as ImgKey[]).map((key) => (
              <label key={key} className="block">
                <span className="text-sm text-muted capitalize mb-1 block">{key} photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="input text-xs"
                  onChange={(e) => setFiles((p) => ({ ...p, [key]: e.target.files?.[0] || null }))}
                />
              </label>
            ))}
          </div>
          <label className="block">
            <span className="text-sm text-muted mb-1 block">Weight (kg)</span>
            <input className="input max-w-xs" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          </label>
          {error && <p className="text-signal text-sm">{error}</p>}
          {successMsg && <p className="text-pulse text-sm">{successMsg}</p>}
          <button className="btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit this week's check-in"}
          </button>
        </div>

        {/* Side-by-Side Photo Comparison */}
        {entries.length >= 2 && (
          <div className="card p-6 mb-10">
            <h2 className="font-display text-2xl mb-4">SIDE-BY-SIDE COMPARISON</h2>
            <div className="flex flex-wrap gap-4 mb-4 items-end">
              <div>
                <p className="text-muted text-xs mb-1">Before (Week A)</p>
                <select
                  className="input w-48"
                  value={compareA ?? ""}
                  onChange={(e) => setCompareA(Number(e.target.value))}
                >
                  <option value="">Select week…</option>
                  {entries.map((e, i) => (
                    <option key={e._id} value={i}>Week of {e.weekOf}</option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-muted text-xs mb-1">After (Week B)</p>
                <select
                  className="input w-48"
                  value={compareB ?? ""}
                  onChange={(e) => setCompareB(Number(e.target.value))}
                >
                  <option value="">Select week…</option>
                  {entries.map((e, i) => (
                    <option key={e._id} value={i}>Week of {e.weekOf}</option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-muted text-xs mb-1">View</p>
                <select
                  className="input w-36"
                  value={compareKey}
                  onChange={(e) => setCompareKey(e.target.value as ImgKey)}
                >
                  {(["front", "back", "left", "right"] as ImgKey[]).map((k) => (
                    <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>

            {entryA && entryB && (
              <div className="grid grid-cols-2 gap-6">
                {([entryA, entryB] as const).map((entry, idx) => (
                  <div key={idx}>
                    <p className="text-muted text-xs mb-2 text-center">
                      {idx === 0 ? "BEFORE" : "AFTER"} — Week of {entry.weekOf}
                      {entry.weightKg ? ` · ${entry.weightKg} kg` : ""}
                    </p>
                    {entry.photoUrls?.[compareKey] ? (
                      <img
                        src={`${API_URL}${entry.photoUrls[compareKey]}`}
                        alt={`${compareKey} ${idx === 0 ? "before" : "after"}`}
                        className="w-full h-80 object-cover rounded-xl border border-white/10"
                      />
                    ) : (
                      <div className="w-full h-80 rounded-xl bg-graphite border border-white/10 flex items-center justify-center">
                        <p className="text-muted text-sm">No {compareKey} photo</p>
                      </div>
                    )}
                    {entry.aiInsights && (
                      <p className="text-pulse text-xs mt-2 italic">{entry.aiInsights}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(!entryA || !entryB) && (
              <p className="text-muted text-sm">Select two weeks above to compare your progress photos side-by-side.</p>
            )}
          </div>
        )}

        {/* History */}
        <h2 className="font-display text-2xl mb-4">HISTORY</h2>
        <div className="space-y-4">
          {entries.length === 0 && <p className="text-muted text-sm">No check-ins yet. Submit your first weekly check-in above!</p>}
          {entries.map((e, i) => (
            <div key={e._id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold">Week of {e.weekOf}{e.weightKg ? ` · ${e.weightKg} kg` : ""}</p>
                  <p className="text-sm text-pulse mt-1">{e.aiInsights}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCompareA(i)}
                    className="text-xs bg-white/10 text-muted px-3 py-1.5 rounded-lg hover:bg-white/15"
                  >
                    Set as Before
                  </button>
                  <button
                    onClick={() => setCompareB(i)}
                    className="text-xs bg-white/10 text-muted px-3 py-1.5 rounded-lg hover:bg-white/15"
                  >
                    Set as After
                  </button>
                </div>
              </div>
              {Object.values(e.photoUrls || {}).some(Boolean) && (
                <div className="grid grid-cols-4 gap-2">
                  {(["front", "back", "left", "right"] as ImgKey[]).map((k) =>
                    e.photoUrls?.[k] ? (
                      <img
                        key={k}
                        src={`${API_URL}${e.photoUrls[k]}`}
                        alt={k}
                        className="w-full h-20 object-cover rounded-lg"
                      />
                    ) : null
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
