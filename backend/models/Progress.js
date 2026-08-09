import mongoose from "mongoose";

const dailyLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    mealsLogged: { type: Number, default: 0 },
    waterLiters: { type: Number, default: 0 },
    workoutDone: { type: Boolean, default: false },
    sleepHours: { type: Number, default: 0 },
    weightKg: Number,
  },
  { timestamps: true }
);
dailyLogSchema.index({ user: 1, date: 1 }, { unique: true });

const weeklyProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    weekOf: { type: String, required: true }, // YYYY-MM-DD (Monday)
    photoUrls: {
      front: String,
      back: String,
      left: String,
      right: String,
    },
    weightKg: Number,
    aiInsights: String,
  },
  { timestamps: true }
);

export const DailyLog = mongoose.model("DailyLog", dailyLogSchema);
export const WeeklyProgress = mongoose.model("WeeklyProgress", weeklyProgressSchema);
