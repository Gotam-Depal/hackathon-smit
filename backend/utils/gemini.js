import Groq from "groq-sdk";
import PromptTemplate from "../models/PromptTemplate.js";
import AILog from "../models/AILog.js";
import Plan from "../models/Plan.js";
import { DailyLog } from "../models/Progress.js";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = "llama-3.3-70b-versatile";

// ─── HELPER: Get stored prompt template ───────────────────────────────────────
async function getPromptTemplate(type) {
  try {
    const tpl = await PromptTemplate.findOne({ type });
    return tpl?.systemPrompt || null;
  } catch {
    return null;
  }
}

function fillTemplate(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "unknown");
}

async function logAICall(type, userId, prompt, start, status, error) {
  try {
    await AILog.create({
      type,
      user: userId,
      promptLength: prompt?.length || 0,
      latencyMs: Date.now() - start,
      status,
      error: error?.message,
    });
  } catch {}
}

// ─── HELPER: Call Groq and parse JSON response ────────────────────────────────
async function generateJSON(prompt) {
  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });
  const text = completion.choices[0]?.message?.content || "";
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("AI returned invalid JSON: " + text.slice(0, 200));
  }
}

// ─── HELPER: Call Groq for plain text ─────────────────────────────────────────
async function generateText(systemPrompt, userPrompt) {
  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });
  return completion.choices[0]?.message?.content?.trim() || "";
}

// ─── DIET PLAN ────────────────────────────────────────────────────────────────
export async function generateDietPlan(user) {
  const start = Date.now();
  let tpl = await getPromptTemplate("diet");
  let prompt;

  if (tpl) {
    prompt = fillTemplate(tpl, {
      goal: user.goal,
      dietaryPreference: user.dietaryPreference,
      allergies: (user.allergies || []).join(", ") || "none",
      estimatedBMI: user.bodyAnalysis?.estimatedBMI || "unknown",
      bmiCategory: user.bodyAnalysis?.bmiCategory || "unknown",
      heightCm: user.bodyAnalysis?.heightCm || "unknown",
      weightKg: user.bodyAnalysis?.weightKg || "unknown",
    });
  } else {
    prompt = `Create a personalized daily diet plan for a user with the following profile:
- Goal: ${user.goal}
- Dietary preference: ${user.dietaryPreference}
- Allergies: ${(user.allergies || []).join(", ") || "none"}
- Estimated BMI: ${user.bodyAnalysis?.estimatedBMI || "unknown"} (${user.bodyAnalysis?.bmiCategory || "unknown"})
- Height (cm): ${user.bodyAnalysis?.heightCm || "unknown"}
- Weight (kg): ${user.bodyAnalysis?.weightKg || "unknown"}

Return a JSON object with this exact structure:
{
  "dailyCalories": number,
  "macros": { "proteinG": number, "carbsG": number, "fatG": number },
  "meals": [ { "name": string, "items": [string], "calories": number } ],
  "notes": [string]
}`;
  }

  try {
    const result = await generateJSON(prompt);
    await logAICall("diet", user._id, prompt, start, "success", null);
    return result;
  } catch (err) {
    await logAICall("diet", user._id, prompt, start, "error", err);
    throw err;
  }
}

// ─── WORKOUT PLAN ─────────────────────────────────────────────────────────────
export async function generateWorkoutPlan(user) {
  const start = Date.now();
  let tpl = await getPromptTemplate("workout");
  let prompt;

  if (tpl) {
    prompt = fillTemplate(tpl, {
      goal: user.goal,
      workoutLocation: user.workoutLocation,
      estimatedBMI: user.bodyAnalysis?.estimatedBMI || "unknown",
      bmiCategory: user.bodyAnalysis?.bmiCategory || "unknown",
      postureNotes: (user.bodyAnalysis?.postureNotes || []).join(", ") || "none",
    });
  } else {
    prompt = `Create a personalized weekly workout plan for a user with the following profile:
- Goal: ${user.goal}
- Workout location: ${user.workoutLocation}
- Estimated BMI: ${user.bodyAnalysis?.estimatedBMI || "unknown"} (${user.bodyAnalysis?.bmiCategory || "unknown"})
- Posture notes: ${(user.bodyAnalysis?.postureNotes || []).join(", ") || "none"}

Return a JSON object with this exact structure:
{
  "location": string,
  "weeklySplit": [
    { "day": string, "focus": string, "exercises": [ { "name": string, "sets": number, "reps": string, "notes": string } ] }
  ],
  "notes": [string]
}
Include all 7 days. Mark rest days with focus "Rest" and an empty exercises array.`;
  }

  try {
    const result = await generateJSON(prompt);
    await logAICall("workout", user._id, prompt, start, "success", null);
    return result;
  } catch (err) {
    await logAICall("workout", user._id, prompt, start, "error", err);
    throw err;
  }
}

// ─── CHAT REPLY (RAG-enhanced) ────────────────────────────────────────────────
export async function generateChatReply({ user, history, message }) {
  const start = Date.now();

  // RAG: Pull today's workout from active plan
  let planSummary = "No active plan.";
  try {
    const activePlan = await Plan.findOne({ user: user._id, active: true, type: "workout" });
    if (activePlan?.workout?.weeklySplit) {
      const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
      const todayPlan = activePlan.workout.weeklySplit.find((d) => d.day === today);
      if (todayPlan) {
        planSummary = `Today (${today}) — ${todayPlan.focus}: ${
          todayPlan.exercises?.map((e) => `${e.name} ${e.sets}x${e.reps}`).join(", ") || "Rest"
        }`;
      }
    }
  } catch {}

  // RAG: Pull recent daily logs
  let recentLogs = "";
  try {
    const logs = await DailyLog.find({ user: user._id }).sort({ date: -1 }).limit(3);
    if (logs.length) {
      recentLogs = logs
        .map((l) => `${l.date}: meals=${l.mealsLogged}, water=${l.waterLiters}L, workout=${l.workoutDone ? "done" : "skipped"}, sleep=${l.sleepHours}h`)
        .join(" | ");
    }
  } catch {}

  const tpl = await getPromptTemplate("chat");
  let systemPrompt;
  if (tpl) {
    systemPrompt = fillTemplate(tpl, {
      goal: user.goal || "not set",
      fitnessScore: user.fitnessScore,
      currentStreak: user.streaks?.current || 0,
      dietaryPreference: user.dietaryPreference,
      allergies: (user.allergies || []).join(", ") || "none",
      planSummary,
    });
  } else {
    systemPrompt = `You are a friendly AI Fitness Coach. Be concise, encouraging, and helpful. You are NOT a doctor — always recommend professional medical advice for injuries or medical conditions.

User profile:
- Goal: ${user.goal || "not set"}
- Fitness score: ${user.fitnessScore}/100
- Current streak: ${user.streaks?.current || 0} days
- Dietary preference: ${user.dietaryPreference || "none"}
- Allergies: ${(user.allergies || []).join(", ") || "none"}
- Today's plan: ${planSummary}${recentLogs ? `\n- Recent habits (last 3 days): ${recentLogs}` : ""}`;
  }

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({
      role: h.role === "user" ? "user" : "assistant",
      content: h.content,
    })),
    { role: "user", content: message },
  ];

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages,
    });
    const reply = completion.choices[0]?.message?.content?.trim() || "I'm here to help! Could you rephrase that?";
    await logAICall("chat", user._id, message, start, "success", null);
    return reply;
  } catch (err) {
    await logAICall("chat", user._id, message, start, "error", err);
    throw err;
  }
}

// ─── PROGRESS INSIGHT ─────────────────────────────────────────────────────────
export async function generateProgressInsight({ previousWeight, currentWeight, goal }) {
  try {
    return await generateText(
      "You are an encouraging fitness coach. Give short, motivating progress insights. Plain text only, no markdown, no bullet points.",
      `Give one short (2-3 sentence) encouraging progress insight for a user whose goal is "${goal}". Previous weight: ${previousWeight ?? "unknown"} kg, current weight: ${currentWeight ?? "unknown"} kg.`
    );
  } catch {
    return "Keep going — consistency is what drives real results!";
  }
}
