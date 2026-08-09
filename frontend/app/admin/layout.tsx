"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const adminLinks = [
  { href: "/admin", label: "Analytics", exact: true },
  { href: "/admin/users", label: "Users & Chats", exact: false },
  { href: "/admin/coach", label: "Coach Inbox", exact: false },
  { href: "/admin/plans", label: "Plans", exact: false },
  { href: "/admin/moderation", label: "Moderation", exact: false },
  { href: "/admin/logs", label: "Logs", exact: false },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted">
          <div className="w-8 h-8 border-2 border-signal border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Checking permissions…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-graphite">
      {/* ── Sidebar ── */}
      <aside className="w-60 bg-graphite2 border-r border-white/8 flex flex-col shrink-0 sticky top-0 h-screen">
        {/* Brand */}
        <div className="px-5 pt-6 pb-5 border-b border-white/8">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-7 h-7 rounded-lg bg-signal/20 flex items-center justify-center text-signal text-sm font-bold">
              A
            </div>
            <div>
              <p className="text-[10px] text-signal tracking-[0.2em] font-semibold">ADMIN PANEL</p>
              <p className="font-display text-sm leading-tight">AI FITNESS</p>
            </div>
          </div>
        </div>

        {/* Admin badge */}
        <div className="px-5 py-3 border-b border-white/8">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-pulse/15 flex items-center justify-center text-pulse text-xs font-bold shrink-0">
              {user.name?.[0]?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{user.name || "Admin"}</p>
              <p className="text-muted text-[10px] truncate">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-muted text-[10px] tracking-[0.2em] font-semibold px-3 mb-2">NAVIGATION</p>
          {adminLinks.map((l) => {
            const active = l.exact
              ? pathname === l.href
              : pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all ${
                  active
                    ? "bg-signal/15 text-signal font-semibold shadow-sm"
                    : "text-muted hover:text-bone hover:bg-white/5"
                }`}
              >
                <span>{l.label}</span>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-signal shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="px-3 pb-4 border-t border-white/8 pt-3 space-y-1">
          <Link
            href="/dashboard"
            className="flex items-center px-3 py-2.5 rounded-xl text-sm text-muted hover:text-bone hover:bg-white/5 transition-all"
          >
            Back to App
          </Link>
          <button
            onClick={logout}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-muted hover:text-signal hover:bg-signal/10 transition-all"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 overflow-y-auto min-h-screen">
        {children}
      </main>
    </div>
  );
}
