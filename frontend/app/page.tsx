"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import PulseDivider from "@/components/PulseDivider";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.push(user.onboardingComplete ? "/dashboard" : "/onboarding");
  }, [user, loading, router]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <p className="text-signal tracking-[0.3em] text-sm mb-4">BODY-AWARE. GOAL-DRIVEN.</p>
      <h1 className="font-display text-6xl md:text-7xl leading-none mb-6">
        TRAIN WITH
        <br />
        AN AI THAT SEES YOU
      </h1>
      <div className="w-64 mb-6">
        <PulseDivider />
      </div>
      <p className="text-muted max-w-md mb-10">
        Upload a few photos, set your goal, and get a diet and workout plan built around your
        actual body — tracked daily, adjusted weekly.
      </p>
      <div className="flex gap-4">
        <a href="/signup" className="btn-primary">Get started</a>
        <a href="/login" className="btn-secondary">Log in</a>
      </div>
    </main>
  );
}
