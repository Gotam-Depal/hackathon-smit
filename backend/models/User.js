import mongoose from "mongoose";

const bodyAnalysisSchema = new mongoose.Schema(
  {
    imageUrls: {
      front: String,
      back: String,
      left: String,
      right: String,
    },
    landmarks: {
      front: [{ x: Number, y: Number, z: Number, visibility: Number }],
    },
    postureNotes: [String],
    estimatedBMI: Number,
    bmiCategory: String,
    heightCm: Number,
    weightKg: Number,
    analyzedAt: Date,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    goal: {
      type: String,
      enum: ["weight_loss", "weight_gain", "muscle_gain", "maintenance", null],
      default: null,
    },
    allergies: [String],
    dietaryPreference: { type: String, default: "none" }, // veg / non-veg / vegan / none
    workoutLocation: { type: String, enum: ["home", "gym"], default: "home" },
    bodyAnalysis: bodyAnalysisSchema,
    streaks: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastLogDate: Date,
    },
    fitnessScore: { type: Number, default: 0 },
    onboardingComplete: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
