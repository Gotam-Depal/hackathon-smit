"use client";

import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [flaggedFilter, setFlaggedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any | null>(null);
  const [editJson, setEditJson] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [flagReason, setFlagReason] = useState("");

  // Custom plan creation
  const [newPlanUserId, setNewPlanUserId] = useState("");
  const [newPlanType, setNewPlanType] = useState("diet");
  const [newPlanJson, setNewPlanJson] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (flaggedFilter) params.flagged = flaggedFilter;
      const { data } = await api.get("/admin/plans", { params });
      setPlans(data.plans);
      setTotal(data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, flaggedFilter]);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  function selectPlan(plan: any) {
    setSelected(plan);
    const data = plan.type === "diet" ? plan.diet : plan.workout;
    setEditJson(JSON.stringify(data, null, 2));
    setFlagReason(plan.flagReason || "");
    setSaveMsg("");
  }

  async function savePlan() {
    if (!selected) return;
    setSaving(true);
    setSaveMsg("");
    try {
      let parsed: any;
      try { parsed = JSON.parse(editJson); } catch { setSaveMsg("❌ Invalid JSON"); setSaving(false); return; }
      const body: any = {};
      if (selected.type === "diet") body.diet = parsed;
      else body.workout = parsed;
      if (flagReason) { body.isFlagged = true; body.flagReason = flagReason; }
      await api.put(`/admin/plans/${selected._id}`, body);
      setSaveMsg("✅ Plan saved!");
      fetchPlans();
    } catch (err: any) {
      setSaveMsg("❌ " + (err?.response?.data?.message || "Save failed"));
    } finally { setSaving(false); }
  }

  async function flagPlan(isFlagged: boolean) {
    if (!selected) return;
    try {
      await api.put(`/admin/plans/${selected._id}`, { isFlagged, flagReason });
      setSaveMsg(`✅ Plan ${isFlagged ? "flagged" : "unflagged"}`);
      fetchPlans();
    } catch (err: any) {
      setSaveMsg("❌ Failed");
    }
  }

  async function createCustomPlan() {
    if (!newPlanUserId || !newPlanJson) return;
    setCreating(true);
    try {
      let parsed = JSON.parse(newPlanJson);
      const body: any = { userId: newPlanUserId, type: newPlanType };
      if (newPlanType === "diet") body.diet = parsed;
      else body.workout = parsed;
      await api.post("/admin/plans/custom", body);
      setNewPlanUserId(""); setNewPlanJson("");
      setSaveMsg("✅ Custom plan created!");
    } catch (err: any) {
      setSaveMsg("❌ " + (err?.response?.data?.message || "Invalid JSON or failed"));
    } finally { setCreating(false); }
  }

  return (
    <div className="p-8">
      <p className="text-signal tracking-widest text-xs mb-2">ADMIN</p>
      <h1 className="font-display text-4xl mb-2">AI PLAN OVERSIGHT</h1>
      <div className="w-full h-px bg-white/10 mb-6" />

      <div className="flex flex-wrap gap-3 mb-6">
        <select className="input w-44" value={flaggedFilter} onChange={(e) => { setFlaggedFilter(e.target.value); setPage(1); }}>
          <option value="">All plans</option>
          <option value="true">Flagged only</option>
        </select>
        <span className="text-muted text-sm self-center">{total} plans</span>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Plans List */}
        <div className="card overflow-hidden">
          {loading ? <p className="p-6 text-muted">Loading…</p> : (
            <table className="w-full text-sm">
              <thead className="border-b border-white/10">
                <tr className="text-muted text-xs">
                  <th className="text-left p-4">User</th>
                  <th className="text-left p-4">Type</th>
                  <th className="text-left p-4">Goal</th>
                  <th className="text-left p-4">Status</th>
                  <th className="p-4"></th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p._id} className="border-b border-white/5 hover:bg-white/3">
                    <td className="p-4">
                      <p className="font-medium text-xs">{p.user?.name || "Unknown"}</p>
                      <p className="text-muted text-xs">{p.user?.email}</p>
                    </td>
                    <td className="p-4 capitalize text-pulse text-xs">{p.type}</td>
                    <td className="p-4 text-muted text-xs capitalize">{p.goal?.replace("_", " ")}</td>
                    <td className="p-4">
                      {p.isFlagged && <span className="text-xs bg-signal/20 text-signal px-2 py-0.5 rounded-full">⚠ Flagged</span>}
                      {p.isCustom && <span className="text-xs bg-pulse/20 text-pulse px-2 py-0.5 rounded-full ml-1">Custom</span>}
                    </td>
                    <td className="p-4">
                      <button onClick={() => selectPlan(p)} className="text-xs text-pulse hover:underline">Edit</button>
                    </td>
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

        {/* Plan Editor */}
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-display text-xl mb-4">PLAN EDITOR</h2>
            {!selected ? (
              <p className="text-muted text-sm">Select a plan to edit.</p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted">Editing {selected.type} plan for <span className="text-bone">{selected.user?.name}</span></p>
                <textarea
                  className="input font-mono text-xs"
                  rows={14}
                  value={editJson}
                  onChange={(e) => setEditJson(e.target.value)}
                />
                <input
                  className="input text-xs"
                  placeholder="Flag reason (optional)…"
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                />
                <div className="flex gap-2 flex-wrap">
                  <button onClick={savePlan} disabled={saving} className="btn-primary text-sm py-2 px-5">
                    {saving ? "Saving…" : "Save Changes"}
                  </button>
                  <button
                    onClick={() => flagPlan(!selected.isFlagged)}
                    className={`text-sm py-2 px-4 rounded-full border ${selected.isFlagged ? "border-pulse text-pulse" : "border-signal text-signal"}`}
                  >
                    {selected.isFlagged ? "Unflag" : "Flag Plan"}
                  </button>
                </div>
                {saveMsg && <p className="text-sm">{saveMsg}</p>}
              </div>
            )}
          </div>

          {/* Custom Plan Creator */}
          <div className="card p-6">
            <h2 className="font-display text-xl mb-4">CREATE CUSTOM PLAN</h2>
            <div className="space-y-3">
              <input
                className="input text-xs"
                placeholder="User ID (MongoDB _id)…"
                value={newPlanUserId}
                onChange={(e) => setNewPlanUserId(e.target.value)}
              />
              <select className="input text-xs" value={newPlanType} onChange={(e) => setNewPlanType(e.target.value)}>
                <option value="diet">Diet Plan</option>
                <option value="workout">Workout Plan</option>
              </select>
              <textarea
                className="input font-mono text-xs"
                rows={6}
                placeholder={newPlanType === "diet"
                  ? '{ "dailyCalories": 2000, "macros": { "proteinG": 150, "carbsG": 200, "fatG": 70 }, "meals": [], "notes": [] }'
                  : '{ "location": "gym", "weeklySplit": [], "notes": [] }'}
                value={newPlanJson}
                onChange={(e) => setNewPlanJson(e.target.value)}
              />
              <button onClick={createCustomPlan} disabled={creating} className="btn-primary text-sm py-2 px-5">
                {creating ? "Creating…" : "Create Plan"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
