import mongoose from "mongoose";

const promptTemplateSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["diet", "workout", "chat"], required: true, unique: true },
    title: { type: String, required: true },
    systemPrompt: { type: String, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("PromptTemplate", promptTemplateSchema);
