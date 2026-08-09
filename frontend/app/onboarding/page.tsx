"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import PulseDivider from "@/components/PulseDivider";

type ImgKey = "front" | "back" | "left" | "right";

const GOALS = [
  { value: "weight_loss", label: "Weight Loss" },
  { value: "weight_gain", label: "Weight Gain" },
  { value: "muscle_gain", label: "Muscle Gain" },
  { value: "maintenance", label: "Maintenance" },
];

// Very lightweight posture heuristic from pose landmarks (normalized 0-1 coords).
function derivePostureNotes(landmarks: any[]): string[] {
  if (!landmarks || landmarks.length < 13) return [];
  const notes: string[] = [];
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];

  if (leftShoulder && rightShoulder) {
    const tilt = Math.abs(leftShoulder.y - rightShoulder.y);
    if (tilt > 0.03) notes.push("Slight shoulder asymmetry detected");
  }
  if (leftHip && rightHip) {
    const tilt = Math.abs(leftHip.y - rightHip.y);
    if (tilt > 0.03) notes.push("Slight hip asymmetry detected");
  }
  if (notes.length === 0) notes.push("Posture appears balanced in the front view");
  return notes;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);

  const [files, setFiles] = useState<Record<ImgKey, File | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  });
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [postureNotes, setPostureNotes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [goal, setGoal] = useState("");
  const [dietaryPreference, setDietaryPreference] = useState("none");
  const [allergiesText, setAllergiesText] = useState("");
  const [workoutLocation, setWorkoutLocation] = useState("home");

  const frontImgRef = useRef<HTMLImageElement>(null);

  function onFileChange(key: ImgKey, file: File | null) {
    setFiles((prev) => ({ ...prev, [key]: file }));
  }

  async function runPoseDetection() {
    if (!files.front) {
      setError("Upload a front-facing photo first — it's used for posture analysis.");
      return;
    }
    setAnalyzing(true);
    setError("");
    try {
      const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
      });

      const url = URL.createObjectURL(files.front);
      const img = frontImgRef.current!;
      img.src = url;
      await new Promise((resolve) => (img.onload = resolve));

      const result = poseLandmarker.detect(img);
      const lm = result.landmarks?.[0] || [];
      setLandmarks(lm);
      setPostureNotes(derivePostureNotes(lm));
      poseLandmarker.close();
    } catch (err) {
      console.error(err);
      setError("Pose detection failed — you can still continue without it.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function submitImagesStep() {
    setError("");
    if (!heightCm || !weightKg) {
      setError("Enter your height and weight.");
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("heightCm", heightCm);
      formData.append("weightKg", weightKg);
      formData.append("landmarksFront", JSON.stringify(landmarks));
      formData.append("postureNotes", JSON.stringify(postureNotes));
      (Object.keys(files) as ImgKey[]).forEach((key) => {
        if (files[key]) formData.append(key, files[key] as File);
      });

      await api.post("/onboarding/images", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setStep(2);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to upload images");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitGoalStep() {
    setError("");
    if (!goal) {
      setError("Select a goal to continue.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/onboarding/goal", {
        goal,
        dietaryPreference,
        allergies: allergiesText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        workoutLocation,
      });
      await refreshUser();
      router.push("/plans");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save goal");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen px-6 py-16 flex justify-center">
      <div className="w-full max-w-xl">
        <p className="text-signal tracking-[0.3em] text-xs mb-2">
          STEP {step} OF 2
        </p>
        <h1 className="font-display text-4xl mb-4">
          {step === 1 ? "BODY ANALYSIS" : "SET YOUR GOAL"}
        </h1>
        <div className="w-40 mb-8">
          <PulseDivider />
        </div>

        {step === 1 && (
          <div className="card p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              {(["front", "back", "left", "right"] as ImgKey[]).map((key) => (
                <label key={key} className="block">
                  <span className="text-sm text-muted capitalize mb-1 block">{key} photo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="input text-xs"
                    onChange={(e) => onFileChange(key, e.target.files?.[0] || null)}
                  />
                </label>
              ))}
            </div>
            <img ref={frontImgRef} alt="" className="hidden" />

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm text-muted mb-1 block">Height (cm)</span>
                <input className="input" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
              </label>
              <label className="block">
                <span className="text-sm text-muted mb-1 block">Weight (kg)</span>
                <input className="input" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
              </label>
            </div>

            <button type="button" className="btn-secondary text-sm" onClick={runPoseDetection} disabled={analyzing}>
              {analyzing ? "Analyzing posture…" : "Run posture analysis (optional)"}
            </button>
            {postureNotes.length > 0 && (
              <ul className="text-sm text-pulse list-disc list-inside">
                {postureNotes.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            )}

            {error && <p className="text-signal text-sm">{error}</p>}

            <button className="btn-primary w-full" onClick={submitImagesStep} disabled={submitting}>
              {submitting ? "Uploading…" : "Continue"}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="card p-6 space-y-5">
            <div>
              <span className="text-sm text-muted mb-2 block">Goal</span>
              <div className="grid grid-cols-2 gap-3">
                {GOALS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGoal(g.value)}
                    className={`rounded-lg border px-4 py-3 text-sm text-left transition-colors ${
                      goal === g.value
                        ? "border-signal text-signal bg-signal/10"
                        : "border-white/15 hover:border-white/30"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-sm text-muted mb-1 block">Dietary preference</span>
              <select className="input" value={dietaryPreference} onChange={(e) => setDietaryPreference(e.target.value)}>
                <option value="none">No preference</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="non-veg">Non-vegetarian</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm text-muted mb-1 block">Allergies (comma separated)</span>
              <input className="input" value={allergiesText} onChange={(e) => setAllergiesText(e.target.value)} placeholder="peanuts, shellfish" />
            </label>

            <label className="block">
              <span className="text-sm text-muted mb-1 block">Workout location</span>
              <select className="input" value={workoutLocation} onChange={(e) => setWorkoutLocation(e.target.value)}>
                <option value="home">Home</option>
                <option value="gym">Gym</option>
              </select>
            </label>

            {error && <p className="text-signal text-sm">{error}</p>}

            <button className="btn-primary w-full" onClick={submitGoalStep} disabled={submitting}>
              {submitting ? "Saving…" : "Generate my plan"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
