"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/plans", label: "Plans" },
  { href: "/tracking", label: "Tracking" },
  { href: "/progress", label: "Progress" },
  { href: "/chat", label: "Coach Chat" },
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="border-b border-white/10 bg-graphite2/60 backdrop-blur sticky top-0 z-10">
      <div className="max-w-5xl mx-auto flex items-center justify-between px-6 py-4">
        <Link href="/dashboard" className="font-display text-2xl tracking-wide text-bone">
          AI FITNESS COACH
        </Link>
        <div className="hidden md:flex gap-6 text-sm text-muted">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-pulse transition-colors">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {user && <span className="text-sm text-muted hidden sm:inline">{user.name}</span>}
          <button onClick={logout} className="btn-secondary text-sm py-2 px-4">
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}

