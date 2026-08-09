"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import Navbar from "@/components/Navbar";
import PulseDivider from "@/components/PulseDivider";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [todayLog, setTodayLog] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    api.get("/tracking/today").then((r) => setTodayLog(r.data.log)).catch(() => {});
    api.get("/plans/current").then((r) => setPlans(r.data.plans)).catch(() => {});
  }, [user]);

  if (loading) return null;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-6 py-10">
        <p className="text-signal tracking-[0.3em] text-xs mb-2">TODAY</p>
        <h1 className="font-display text-4xl mb-2">HEY {user?.name?.toUpperCase()}</h1>
        <div className="w-40 mb-8"><PulseDivider /></div>

        <div className="grid sm:grid-cols-3 gap-4 mb-10">
          <div className="card p-5">
            <p className="text-muted text-sm mb-1">Fitness score</p>
            <p className="font-display text-4xl text-pulse">{user?.fitnessScore ?? 0}</p>
          </div>
          <div className="card p-5">
            <p className="text-muted text-sm mb-1">Current streak</p>
            <p className="font-display text-4xl text-signal">{user?.streaks?.current ?? 0} days</p>
          </div>
          <div className="card p-5">
            <p className="text-muted text-sm mb-1">Goal</p>
            <p className="font-display text-2xl">{(user?.goal || "not set").replace("_", " ")}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-display text-2xl mb-3">Today's habits</h2>
            {todayLog ? (
              <ul className="text-sm text-muted space-y-1">
                <li>Meals logged: {todayLog.mealsLogged}</li>
                <li>Water: {todayLog.waterLiters} L</li>
                <li>Workout done: {todayLog.workoutDone ? "Yes" : "Not yet"}</li>
                <li>Sleep: {todayLog.sleepHours} h</li>
              </ul>
            ) : (
              <p className="text-muted text-sm">Nothing logged yet today.</p>
            )}
            <Link href="/tracking" className="btn-secondary inline-block mt-4 text-sm">Log today</Link>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-2xl mb-3">Active plans</h2>
            {plans.length === 0 ? (
              <p className="text-muted text-sm">No active plan yet.</p>
            ) : (
              <ul className="text-sm text-muted space-y-1">
                {plans.map((p) => (
                  <li key={p._id} className="capitalize">{p.type} plan — {p.goal?.replace("_", " ")}</li>
                ))}
              </ul>
            )}
            <Link href="/plans" className="btn-secondary inline-block mt-4 text-sm">View plans</Link>
          </div>
        </div>
      </main>
    </>
  );
}
