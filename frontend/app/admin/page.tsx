"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

type Analytics = {
  totalUsers: number;
  bannedUsers: number;
  activeThisWeek: number;
  totalPlans: number;
  aiCallsToday: number;
  aiSuccessRate: number;
  avgFitnessScore: number;
  aiUsageByType: { _id: string; count: number; avgLatency: number }[];
  userGrowth: { _id: string; count: number }[];
};

function StatCard({
  label,
  value,
  sub,
  color = "text-bone",
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="card p-5 hover:border-white/15 transition-colors">
      <p className="text-muted text-xs uppercase tracking-wider font-semibold mb-3">{label}</p>
      <p className={`font-display text-4xl ${color}`}>{value}</p>
      {sub && <p className="text-muted text-xs mt-2">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/admin/analytics")
      .then((r) => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-white/8 rounded-lg" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-10 flex flex-col items-center justify-center gap-3 text-signal">
        <p className="font-display text-xl">Failed to load analytics.</p>
        <p className="text-muted text-sm">Check that the backend is running.</p>
      </div>
    );
  }

  const maxGrowth = Math.max(...data.userGrowth.map((x) => x.count), 1);

  return (
    <div className="p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <p className="text-signal tracking-[0.25em] text-xs font-semibold mb-1">ADMIN</p>
        <h1 className="font-display text-4xl mb-1">ANALYTICS DASHBOARD</h1>
        <p className="text-muted text-sm">Real-time overview of your fitness platform.</p>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Users" value={data.totalUsers} color="text-pulse"
          sub={`${data.bannedUsers} banned`} />
        <StatCard label="Active This Week" value={data.activeThisWeek}
          sub="Logged activity in 7 days" color="text-signal" />
        <StatCard label="Active Plans" value={data.totalPlans}
          sub="Diet & workout plans" />
        <StatCard label="Avg Fitness Score" value={data.avgFitnessScore}
          color={data.avgFitnessScore >= 60 ? "text-pulse" : "text-signal"} />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="AI Calls Today" value={data.aiCallsToday} />
        <StatCard
          label="AI Success Rate"
          value={`${data.aiSuccessRate}%`}
          color={data.aiSuccessRate >= 90 ? "text-pulse" : "text-signal"}
          sub={data.aiSuccessRate >= 90 ? "Excellent reliability" : "Below target"}
        />
        <StatCard
          label="Banned Users"
          value={data.bannedUsers}
          color={data.bannedUsers > 0 ? "text-signal" : "text-muted"}
          sub={data.bannedUsers === 0 ? "All users in good standing" : "Review needed"}
        />
      </div>

      {/* AI Usage by Type */}
      {data.aiUsageByType.length > 0 && (
        <div className="card p-6 mb-6">
          <h2 className="font-display text-xl mb-1">AI USAGE BY TYPE</h2>
          <p className="text-muted text-xs mb-5">Total calls per AI feature with average latency</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {data.aiUsageByType.map((t) => (
              <div
                key={t._id}
                className="bg-graphite border border-white/8 rounded-xl p-4 hover:border-white/15 transition-colors"
              >
                <p className="text-muted text-xs capitalize mb-2 font-semibold uppercase tracking-wider">
                  {t._id} generation
                </p>
                <p className="font-display text-3xl text-pulse mb-1">{t.count}</p>
                <div className="flex items-center justify-between">
                  <p className="text-muted text-xs">Avg latency</p>
                  <span
                    className={`text-xs font-semibold ${
                      t.avgLatency < 2000 ? "text-pulse" : t.avgLatency < 5000 ? "text-bone" : "text-signal"
                    }`}
                  >
                    {Math.round(t.avgLatency)}ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Growth Chart */}
      <div className="card p-6">
        <h2 className="font-display text-xl mb-1">USER GROWTH</h2>
        <p className="text-muted text-xs mb-6">New registrations over the last 30 days</p>
        {data.userGrowth.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-muted gap-2">
            <p className="text-sm">No registration data yet.</p>
          </div>
        ) : (
          <div className="flex items-end gap-1 h-40">
            {data.userGrowth.map((d, i) => {
              const pct = (d.count / maxGrowth) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-graphite2 border border-white/10 text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                    {d._id}: <span className="text-pulse font-bold">{d.count}</span>
                  </div>
                  <div
                    className="w-full rounded-t-sm transition-all bg-gradient-to-t from-signal/60 to-pulse/80 hover:from-signal hover:to-pulse"
                    style={{ height: `${Math.max(pct, 4)}%`, minHeight: "4px" }}
                  />
                </div>
              );
            })}
          </div>
        )}
        {data.userGrowth.length > 0 && (
          <div className="flex justify-between mt-2">
            <span className="text-muted text-xs">{data.userGrowth[0]?._id}</span>
            <span className="text-muted text-xs">{data.userGrowth[data.userGrowth.length - 1]?._id}</span>
          </div>
        )}
      </div>
    </div>
  );
}
