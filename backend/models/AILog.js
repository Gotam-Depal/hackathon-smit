import mongoose from "mongoose";

const aiLogSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["diet", "workout", "chat", "progress"], required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    promptLength: Number,
    responseLength: Number,
    latencyMs: Number,
    status: { type: String, enum: ["success", "error"], default: "success" },
    error: String,
  },
  { timestamps: true }
);

export default mongoose.model("AILog", aiLogSchema);
