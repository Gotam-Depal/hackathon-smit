import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["user", "assistant", "coach"], required: true },
    content: { type: String, required: true },
    isFlagged: { type: Boolean, default: false },
    flagReason: String,
    // Set when role === "coach" — tracks which admin sent the reply
    coachId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("ChatMessage", chatMessageSchema);
