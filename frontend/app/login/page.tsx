"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const [roleMode, setRoleMode] = useState<"user" | "admin">("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password, roleMode);
    } catch (err: any) {
      if (err?.message && !err?.response) {
        setError(err.message);
      } else if (err?.response) {
        setError(err.response.data?.message || "Invalid credentials");
      } else if (err?.request) {
        setError("Can't reach the server. Please check backend status.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-graphite">
      <div className="card w-full max-w-sm p-8 border border-white/10 shadow-2xl">
        <h1 className="font-display text-3xl mb-1 text-center font-bold tracking-tight">WELCOME BACK</h1>
        <p className="text-muted text-xs text-center mb-6">Select your account type to proceed</p>

        {/* Role Selection Tabs */}
        <div className="grid grid-cols-2 p-1 bg-black/40 border border-white/10 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => { setRoleMode("user"); setError(""); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              roleMode === "user"
                ? "bg-pulse text-graphite shadow-sm"
                : "text-muted hover:text-white"
            }`}
          >
            User Login
          </button>
          <button
            type="button"
            onClick={() => { setRoleMode("admin"); setError(""); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              roleMode === "admin"
                ? "bg-signal text-graphite shadow-sm"
                : "text-muted hover:text-white"
            }`}
          >
            Admin Login
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-muted font-semibold uppercase tracking-wider block mb-1">
              {roleMode === "admin" ? "Admin Email" : "User Email"}
            </label>
            <input
              className="input text-sm"
              type="email"
              placeholder={roleMode === "admin" ? "admin@example.com" : "user@example.com"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-xs text-muted font-semibold uppercase tracking-wider block mb-1">Password</label>
            <input
              className="input text-sm"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="text-signal text-xs font-semibold leading-relaxed">{error}</p>}

          <button
            className={`w-full text-sm font-extrabold py-3 rounded-full transition-all shadow-md ${
              roleMode === "admin" ? "bg-signal text-graphite" : "bg-pulse text-graphite"
            }`}
            disabled={submitting}
          >
            {submitting ? "Authenticating…" : roleMode === "admin" ? "Log in as Admin" : "Log in as User"}
          </button>
        </form>

        {roleMode === "user" && (
          <div className="mt-6 pt-6 border-t border-white/8 text-center text-xs text-muted">
            No account yet? <Link href="/signup" className="text-pulse font-semibold">Sign up</Link>
          </div>
        )}
      </div>
    </main>
  );
}
