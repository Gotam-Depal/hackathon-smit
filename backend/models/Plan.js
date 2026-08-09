import mongoose from "mongoose";

const planSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["diet", "workout"], required: true },
    goal: String,
    active: { type: Boolean, default: true },
    source: { type: String, enum: ["ai", "admin"], default: "ai" },
    // Diet plan shape
    diet: {
      dailyCalories: Number,
      macros: { proteinG: Number, carbsG: Number, fatG: Number },
      meals: [
        {
          name: String, // Breakfast / Lunch / Dinner / Snack
          items: [String],
          calories: Number,
        },
      ],
      notes: [String],
    },
    // Workout plan shape
    workout: {
      location: String, // home / gym
      weeklySplit: [
        {
          day: String, // Monday..Sunday
          focus: String, // e.g. Push, Pull, Legs, Rest
          exercises: [
            {
              name: String,
              sets: Number,
              reps: String,
              notes: String,
            },
          ],
        },
      ],
      notes: [String],
    },
    rawModelResponse: String,
    isFlagged: { type: Boolean, default: false },
    flagReason: String,
    isCustom: { type: Boolean, default: false },
    createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Plan", planSchema);
