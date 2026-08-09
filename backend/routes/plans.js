import express from "express";
import { verifyJWT } from "../middleware/auth.js";
import Plan from "../models/Plan.js";
import User from "../models/User.js";
import { generateDietPlan, generateWorkoutPlan } from "../utils/gemini.js";

const router = express.Router();

router.post("/generate", verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.onboardingComplete) {
      return res.status(400).json({ message: "Complete onboarding before generating a plan" });
    }

    const [dietJson, workoutJson] = await Promise.all([
      generateDietPlan(user),
      generateWorkoutPlan(user),
    ]);

    await Plan.updateMany({ user: user._id, active: true }, { active: false });

    const dietPlan = await Plan.create({
      user: user._id,
      type: "diet",
      goal: user.goal,
      diet: dietJson,
      rawModelResponse: JSON.stringify(dietJson),
    });

    const workoutPlan = await Plan.create({
      user: user._id,
      type: "workout",
      goal: user.goal,
      workout: workoutJson,
      rawModelResponse: JSON.stringify(workoutJson),
    });

    res.status(201).json({ dietPlan, workoutPlan });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/current", verifyJWT, async (req, res) => {
  try {
    const plans = await Plan.find({ user: req.user._id, active: true }).sort({ createdAt: -1 });
    res.json({ plans });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/history", verifyJWT, async (req, res) => {
  try {
    const plans = await Plan.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ plans });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
