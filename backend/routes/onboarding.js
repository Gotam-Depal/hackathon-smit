import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { verifyJWT } from "../middleware/auth.js";
import User from "../models/User.js";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${req.user._id}-${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    cb(ok ? null : new Error("Only jpeg/png/webp images are allowed"), ok);
  },
});

function bmiCategory(bmi) {
  if (!bmi) return "unknown";
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "overweight";
  return "obese";
}

// Step 1: upload 4 body images (front/back/left/right) + client-computed MediaPipe landmarks for "front"
router.post(
  "/images",
  verifyJWT,
  upload.fields([
    { name: "front", maxCount: 1 },
    { name: "back", maxCount: 1 },
    { name: "left", maxCount: 1 },
    { name: "right", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { heightCm, weightKg, landmarksFront, postureNotes } = req.body;
      if (!heightCm || !weightKg) {
        return res.status(400).json({ message: "heightCm and weightKg are required" });
      }

      const files = req.files || {};
      const imageUrls = {};
      for (const key of ["front", "back", "left", "right"]) {
        if (files[key]?.[0]) {
          imageUrls[key] = `/uploads/${files[key][0].filename}`;
        }
      }

      const heightM = Number(heightCm) / 100;
      const estimatedBMI = Number(
        (Number(weightKg) / (heightM * heightM)).toFixed(1)
      );

      let parsedLandmarks = [];
      try {
        parsedLandmarks = landmarksFront ? JSON.parse(landmarksFront) : [];
      } catch {
        parsedLandmarks = [];
      }

      let parsedPostureNotes = [];
      try {
        parsedPostureNotes = postureNotes ? JSON.parse(postureNotes) : [];
      } catch {
        parsedPostureNotes = [];
      }

      const user = await User.findByIdAndUpdate(
        req.user._id,
        {
          bodyAnalysis: {
            imageUrls,
            landmarks: { front: parsedLandmarks },
            postureNotes: parsedPostureNotes,
            estimatedBMI,
            bmiCategory: bmiCategory(estimatedBMI),
            heightCm: Number(heightCm),
            weightKg: Number(weightKg),
            analyzedAt: new Date(),
          },
        },
        { new: true }
      ).select("-password");

      res.json({ user });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// Step 2: goal + preferences
router.post("/goal", verifyJWT, async (req, res) => {
  try {
    const { goal, dietaryPreference, allergies, workoutLocation } = req.body;
    const validGoals = ["weight_loss", "weight_gain", "muscle_gain", "maintenance"];
    if (!validGoals.includes(goal)) {
      return res.status(400).json({ message: "Invalid goal" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        goal,
        dietaryPreference: dietaryPreference || "none",
        allergies: allergies || [],
        workoutLocation: workoutLocation || "home",
        onboardingComplete: true,
      },
      { new: true }
    ).select("-password");

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
