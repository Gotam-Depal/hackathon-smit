import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { verifyJWT } from "../middleware/auth.js";
import { WeeklyProgress } from "../models/Progress.js";
import { generateProgressInsight } from "../utils/gemini.js";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${req.user._id}-progress-${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});
const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });

function mondayOf(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff)).toISOString().slice(0, 10);
}

router.post(
  "/weekly",
  verifyJWT,
  upload.fields([
    { name: "front", maxCount: 1 },
    { name: "back", maxCount: 1 },
    { name: "left", maxCount: 1 },
    { name: "right", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { weightKg } = req.body;
      const weekOf = mondayOf(new Date());

      const files = req.files || {};
      const photoUrls = {};
      for (const key of ["front", "back", "left", "right"]) {
        if (files[key]?.[0]) photoUrls[key] = `/uploads/${files[key][0].filename}`;
      }

      const previous = await WeeklyProgress.findOne({ user: req.user._id }).sort({ createdAt: -1 });

      let aiInsights = "";
      try {
        aiInsights = await generateProgressInsight({
          previousWeight: previous?.weightKg,
          currentWeight: weightKg ? Number(weightKg) : undefined,
          goal: req.user.goal,
        });
      } catch {
        aiInsights = "Keep going — consistency is what drives results.";
      }

      const entry = await WeeklyProgress.findOneAndUpdate(
        { user: req.user._id, weekOf },
        { $set: { photoUrls, weightKg: weightKg ? Number(weightKg) : undefined, aiInsights } },
        { new: true, upsert: true }
      );

      res.json({ entry });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.get("/history", verifyJWT, async (req, res) => {
  try {
    const entries = await WeeklyProgress.find({ user: req.user._id }).sort({ weekOf: -1 });
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
