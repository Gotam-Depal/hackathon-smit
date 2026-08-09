"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

type PromptTemplate = {
  _id: string;
  type: "diet" | "workout" | "chat";
  title: string;
  systemPrompt: string;
  updatedAt: string;
};

const DESCRIPTIONS = {
  diet: "Used when generating personalized daily diet plans with Gemini. Use {goal}, {dietaryPreference}, {allergies}, {estimatedBMI}, {bmiCategory}, {heightCm}, {weightKg} as placeholders.",
  workout: "Used when generating weekly workout splits. Use {goal}, {workoutLocation}, {estimatedBMI}, {bmiCategory}, {postureNotes} as placeholders.",
  chat: "Used as the system context for the AI coach chatbot. Use {goal}, {fitnessScore}, {currentStreak}, {dietaryPreference}, {allergies}, {planSummary} as placeholders.",
};

export default function AdminPromptsPage() {
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PromptTemplate | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api.get("/admin/prompts")
      .then((r) => { setTemplates(r.data.templates); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function select(t: PromptTemplate) {
    setSelected(t);
    setEditPrompt(t.systemPrompt);
    setEditTitle(t.title);
    setMsg("");
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setMsg("");
    try {
      const { data } = await api.put(`/admin/prompts/${selected.type}`, {
        systemPrompt: editPrompt,
        title: editTitle,
      });
      setTemplates((prev) => prev.map((t) => t.type === selected.type ? data.template : t));
      setSelected(data.template);
      setMsg("✅ Prompt saved successfully!");
    } catch (err: any) {
      setMsg("❌ " + (err?.response?.data?.message || "Save failed"));
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!selected) return;
    const conf = confirm("Reset this template to the default? This will overwrite your custom prompt.");
    if (!conf) return;
    const defaults: Record<string, string> = {
      diet: `You are a certified nutrition assistant. Create a personalized daily diet plan.\nUser profile:\n- Goal: {goal}\n- Dietary preference: {dietaryPreference}\n- Allergies: {allergies}\n- Estimated BMI: {estimatedBMI} ({bmiCategory})\n- Height (cm): {heightCm}\n- Weight (kg): {weightKg}\n\nRespond with ONLY valid JSON, no markdown, matching exactly this shape:\n{\n  "dailyCalories": number,\n  "macros": { "proteinG": number, "carbsG": number, "fatG": number },\n  "meals": [ { "name": string, "items": [string], "calories": number } ],\n  "notes": [string]\n}\nAvoid any allergens listed above. Keep meals realistic and region-neutral.`,
      workout: `You are a certified strength & conditioning coach. Create a personalized weekly workout split.\nUser profile:\n- Goal: {goal}\n- Location: {workoutLocation}\n- Estimated BMI: {estimatedBMI} ({bmiCategory})\n- Posture notes: {postureNotes}\n\nRespond with ONLY valid JSON, no markdown, matching exactly this shape:\n{\n  "location": string,\n  "weeklySplit": [\n    { "day": string, "focus": string, "exercises": [ { "name": string, "sets": number, "reps": string, "notes": string } ] }\n  ],\n  "notes": [string]\n}\nInclude all 7 days (mark rest days with focus "Rest" and empty exercises array).`,
      chat: `You are the AI Fitness Coach chatbot. Answer using this user's context. Be concise, encouraging, and safe.\n\nUser context:\n- Goal: {goal}\n- Fitness score: {fitnessScore}\n- Current streak: {currentStreak} days\n- Dietary preference: {dietaryPreference}\n- Allergies: {allergies}\n- Active Plan Summary: {planSummary}`,
    };
    setEditPrompt(defaults[selected.type] || "");
  }

  return (
    <div className="p-8">
      <p className="text-signal tracking-widest text-xs mb-2">ADMIN</p>
      <h1 className="font-display text-4xl mb-2">AI PROMPT TEMPLATES</h1>
      <div className="w-full h-px bg-white/10 mb-6" />
      <p className="text-muted text-sm mb-6">Edit the system prompts sent to Gemini for each feature. Use placeholders like <code className="bg-white/10 px-1 rounded">{"{goal}"}</code> to inject user data.</p>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Template List */}
        <div className="space-y-3">
          {loading ? <p className="text-muted">Loading…</p> : templates.map((t) => (
            <button
              key={t._id}
              onClick={() => select(t)}
              className={`w-full text-left card p-4 transition-colors hover:border-white/20 ${selected?._id === t._id ? "border-signal/50 bg-signal/5" : ""}`}
            >
              <p className="font-semibold capitalize">{t.type} Plan</p>
              <p className="text-muted text-xs mt-1">{t.title}</p>
              <p className="text-muted text-xs mt-1">Updated {new Date(t.updatedAt).toLocaleDateString()}</p>
            </button>
          ))}
        </div>

        {/* Editor */}
        <div className="lg:col-span-2 card p-6">
          {!selected ? (
            <p className="text-muted text-sm">Select a template to edit.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-signal text-xs tracking-widest mb-1 uppercase">{selected.type} template</p>
                <input
                  className="input font-semibold"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Template title…"
                />
              </div>

              <div className="bg-graphite rounded-lg p-3 text-xs text-muted">
                <p className="font-semibold text-bone mb-1">Available placeholders:</p>
                <p>{DESCRIPTIONS[selected.type]}</p>
              </div>

              <textarea
                className="input font-mono text-sm"
                rows={16}
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
              />

              <div className="flex gap-3 flex-wrap">
                <button onClick={save} disabled={saving} className="btn-primary text-sm py-2 px-6">
                  {saving ? "Saving…" : "Save Prompt"}
                </button>
                <button onClick={reset} className="btn-secondary text-sm py-2 px-4">
                  Reset to Default
                </button>
              </div>
              {msg && <p className="text-sm">{msg}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
