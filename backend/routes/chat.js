import express from "express";
import { verifyJWT } from "../middleware/auth.js";
import ChatMessage from "../models/ChatMessage.js";
import { generateChatReply } from "../utils/gemini.js";

const router = express.Router();

router.post("/message", verifyJWT, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: "message is required" });
    }

    const history = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);
    history.reverse();

    await ChatMessage.create({ user: req.user._id, role: "user", content: message });

    const reply = await generateChatReply({ user: req.user, history, message });

    const saved = await ChatMessage.create({
      user: req.user._id,
      role: "assistant",
      content: reply,
    });

    res.json({ reply: saved });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/history", verifyJWT, async (req, res) => {
  try {
    const messages = await ChatMessage.find({ user: req.user._id }).sort({ createdAt: 1 }).limit(100);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
