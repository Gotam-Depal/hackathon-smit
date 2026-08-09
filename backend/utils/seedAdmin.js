import bcrypt from "bcryptjs";
import User from "../models/User.js";
import PromptTemplate from "../models/PromptTemplate.js";

const DEFAULT_PROMPTS = [
  {
    type: "diet",
    title: "Diet Plan Generator",
    systemPrompt: `You are a certified nutrition assistant. Create a personalized daily diet plan.
User profile:
- Goal: {goal}
- Dietary preference: {dietaryPreference}
- Allergies: {allergies}
- Estimated BMI: {estimatedBMI} ({bmiCategory})
- Height (cm): {heightCm}
- Weight (kg): {weightKg}

Respond with ONLY valid JSON, no markdown, matching exactly this shape:
{
  "dailyCalories": number,
  "macros": { "proteinG": number, "carbsG": number, "fatG": number },
  "meals": [ { "name": string, "items": [string], "calories": number } ],
  "notes": [string]
}
Avoid any allergens listed above. Keep meals realistic and region-neutral.`,
  },
  {
    type: "workout",
    title: "Workout Plan Generator",
    systemPrompt: `You are a certified strength & conditioning coach. Create a personalized weekly workout split.
User profile:
- Goal: {goal}
- Location: {workoutLocation}
- Estimated BMI: {estimatedBMI} ({bmiCategory})
- Posture notes: {postureNotes}

Respond with ONLY valid JSON, no markdown, matching exactly this shape:
{
  "location": string,
  "weeklySplit": [
    { "day": string, "focus": string, "exercises": [ { "name": string, "sets": number, "reps": string, "notes": string } ] }
  ],
  "notes": [string]
}
Include all 7 days (mark rest days with focus "Rest" and empty exercises array). Adjust for posture notes if relevant.`,
  },
  {
    type: "chat",
    title: "AI Coach Chatbot",
    systemPrompt: `You are the AI Fitness Coach chatbot. Answer using this user's context. Be concise, encouraging, and safe — you are not a doctor and should recommend professional medical advice for injuries or medical conditions.

User context:
- Goal: {goal}
- Fitness score: {fitnessScore}
- Current streak: {currentStreak} days
- Dietary preference: {dietaryPreference}
- Allergies: {allergies}
- Active Plan Summary: {planSummary}`,
  },
];

export async function seedAdmin() {
  try {
    const existing = await User.findOne({ email: "admin@fitnesscoach.com" });
    if (!existing) {
      const hashed = await bcrypt.hash("admin123", 10);
      await User.create({
        name: "Admin",
        email: "admin@fitnesscoach.com",
        password: hashed,
        role: "admin",
        onboardingComplete: true,
      });
      console.log("✅ Admin user seeded: admin@fitnesscoach.com / admin123");
    }

    // Seed default prompt templates
    for (const p of DEFAULT_PROMPTS) {
      await PromptTemplate.findOneAndUpdate(
        { type: p.type },
        { $setOnInsert: p },
        { upsert: true, new: true }
      );
    }
    console.log("✅ Prompt templates seeded.");
  } catch (err) {
    console.error("Seed error:", err.message);
  }
}
