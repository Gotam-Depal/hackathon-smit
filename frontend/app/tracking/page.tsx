"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import Navbar from "@/components/Navbar";
import PulseDivider from "@/components/PulseDivider";

export default function TrackingPage() {
  const { refreshUser } = useAuth();
  const [mealsLogged, setMealsLogged] = useState(0);
  const [waterLiters, setWaterLiters] = useState(0);
  const [workoutDone, setWorkoutDone] = useState(false);
  const [sleepHours, setSleepHours] = useState(0);
  const [weightKg, setWeightKg] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  async function loadToday() {
    const { data } = await api.get("/tracking/today");
    if (data.log) {
      setMealsLogged(data.log.mealsLogged);
      setWaterLiters(data.log.waterLiters);
      setWorkoutDone(data.log.workoutDone);
      setSleepHours(data.log.sleepHours);
    }
  }

  async function loadHistory() {
    const { data } = await api.get("/tracking/history");
    setHistory(data.logs);
  }

  useEffect(() => {
    loadToday();
    loadHistory();
  }, []);

  async function save() {
    setSaving(true);
    setSaved(false);
    try {
      await api.post("/tracking/log", {
        mealsLogged,
        waterLiters,
        workoutDone,
        sleepHours,
        weightKg: weightKg ? Number(weightKg) : undefined,
      });
      await refreshUser();
      await loadHistory();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <p className="text-signal tracking-[0.3em] text-xs mb-2">DAILY HABITS</p>
        <h1 className="font-display text-4xl mb-2">LOG TODAY</h1>
        <div className="w-40 mb-8"><PulseDivider /></div>

        <div className="card p-6 space-y-5">
          <label className="block">
            <span className="text-sm text-muted mb-1 block">Meals logged (0–4+)</span>
            <input className="input" type="number" min={0} value={mealsLogged} onChange={(e) => setMealsLogged(Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="text-sm text-muted mb-1 block">Water (liters)</span>
            <input className="input" type="number" step="0.1" min={0} value={waterLiters} onChange={(e) => setWaterLiters(Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={workoutDone} onChange={(e) => setWorkoutDone(e.target.checked)} />
            <span className="text-sm">Workout completed today</span>
          </label>
          <label className="block">
            <span className="text-sm text-muted mb-1 block">Sleep (hours)</span>
            <input className="input" type="number" step="0.5" min={0} value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="text-sm text-muted mb-1 block">Weight today (kg, optional)</span>
            <input className="input" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          </label>

          <button className="btn-primary w-full" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save today's log"}
          </button>
          {saved && <p className="text-pulse text-sm">Saved — streak updated.</p>}
        </div>

        <h2 className="font-display text-2xl mt-10 mb-4">Last 30 days</h2>
        <div className="card p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted text-left">
              <tr>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Meals</th>
                <th className="py-2 pr-4">Water</th>
                <th className="py-2 pr-4">Workout</th>
                <th className="py-2 pr-4">Sleep</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h._id} className="border-t border-white/5">
                  <td className="py-2 pr-4">{h.date}</td>
                  <td className="py-2 pr-4">{h.mealsLogged}</td>
                  <td className="py-2 pr-4">{h.waterLiters} L</td>
                  <td className="py-2 pr-4">{h.workoutDone ? "✓" : "—"}</td>
                  <td className="py-2 pr-4">{h.sleepHours} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
