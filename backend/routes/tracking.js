import express from "express";
import { verifyJWT } from "../middleware/auth.js";
import { DailyLog } from "../models/Progress.js";
import User from "../models/User.js";

const router = express.Router();

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function computeFitnessScore(log) {
  let score = 0;
  score += Math.min(log.mealsLogged, 4) * 10; // up to 40
  score += Math.min(log.waterLiters, 3) * 10; // up to 30
  score += log.workoutDone ? 20 : 0;
  score += log.sleepHours >= 7 ? 10 : 0;
  return Math.min(score, 100);
}

router.post("/log", verifyJWT, async (req, res) => {
  try {
    const { mealsLogged, waterLiters, workoutDone, sleepHours, weightKg } = req.body;
    const date = todayStr();

    const log = await DailyLog.findOneAndUpdate(
      { user: req.user._id, date },
      {
        $set: {
          mealsLogged: mealsLogged ?? 0,
          waterLiters: waterLiters ?? 0,
          workoutDone: !!workoutDone,
          sleepHours: sleepHours ?? 0,
          ...(weightKg ? { weightKg } : {}),
        },
      },
      { new: true, upsert: true }
    );

    // streak logic
    const user = await User.findById(req.user._id);
    const lastLogDate = user.streaks?.lastLogDate
      ? new Date(user.streaks.lastLogDate).toISOString().slice(0, 10)
      : null;

    let current = user.streaks?.current || 0;
    if (lastLogDate === date) {
      // already logged today, keep streak
    } else if (lastLogDate === yesterdayStr()) {
      current += 1;
    } else {
      current = 1;
    }
    const longest = Math.max(current, user.streaks?.longest || 0);
    const fitnessScore = computeFitnessScore(log);

    user.streaks = { current, longest, lastLogDate: new Date() };
    user.fitnessScore = fitnessScore;
    await user.save();

    res.json({ log, streaks: user.streaks, fitnessScore });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/today", verifyJWT, async (req, res) => {
  try {
    const log = await DailyLog.findOne({ user: req.user._id, date: todayStr() });
    res.json({ log });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/history", verifyJWT, async (req, res) => {
  try {
    const logs = await DailyLog.find({ user: req.user._id }).sort({ date: -1 }).limit(30);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
