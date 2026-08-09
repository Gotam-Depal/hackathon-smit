import express from "express";
import path from "path";
import fs from "fs";
import { verifyJWT, checkRole } from "../middleware/auth.js";
import User from "../models/User.js";
import Plan from "../models/Plan.js";
import ChatMessage from "../models/ChatMessage.js";
import { WeeklyProgress, DailyLog } from "../models/Progress.js";
import PromptTemplate from "../models/PromptTemplate.js";
import AILog from "../models/AILog.js";
import AdminLog from "../models/AdminLog.js";

const router = express.Router();

// All admin routes require JWT + admin role
router.use(verifyJWT, checkRole("admin"));

// Helper to create an audit log entry
async function audit(adminId, action, target, targetId, details) {
  try {
    await AdminLog.create({ admin: adminId, action, target, targetId, details });
  } catch {}
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
router.get("/analytics", async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: "user" });
    const bannedUsers = await User.countDocuments({ isBanned: true });

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeThisWeek = await DailyLog.distinct("user", { createdAt: { $gte: sevenDaysAgo } });

    const totalPlans = await Plan.countDocuments({ active: true });
    const aiCallsToday = await AILog.countDocuments({
      createdAt: { $gte: new Date(new Date().toISOString().slice(0, 10)) },
    });

    const aiSuccessCount = await AILog.countDocuments({ status: "success" });
    const aiTotalCount = await AILog.countDocuments();
    const aiSuccessRate = aiTotalCount > 0 ? Math.round((aiSuccessCount / aiTotalCount) * 100) : 100;

    const avgFitnessScore = await User.aggregate([
      { $match: { role: "user" } },
      { $group: { _id: null, avg: { $avg: "$fitnessScore" } } },
    ]);

    const aiUsageByType = await AILog.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 }, avgLatency: { $avg: "$latencyMs" } } },
    ]);

    const userGrowth = await User.aggregate([
      { $match: { role: "user", createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      totalUsers,
      bannedUsers,
      activeThisWeek: activeThisWeek.length,
      totalPlans,
      aiCallsToday,
      aiSuccessRate,
      avgFitnessScore: Math.round(avgFitnessScore[0]?.avg || 0),
      aiUsageByType,
      userGrowth,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── USER MANAGEMENT ──────────────────────────────────────────────────────────
router.get("/users", async (req, res) => {
  try {
    const { search, banned, page = 1, limit = 20 } = req.query;
    const query = { role: "user" };
    if (search) query.$or = [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }];
    if (banned === "true") query.isBanned = true;
    if (banned === "false") query.isBanned = false;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ users, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/users/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const plans = await Plan.find({ user: req.params.id }).sort({ createdAt: -1 }).limit(5);
    const recentLogs = await DailyLog.find({ user: req.params.id }).sort({ date: -1 }).limit(14);
    const progress = await WeeklyProgress.find({ user: req.params.id }).sort({ weekOf: -1 }).limit(6);
    const chatCount = await ChatMessage.countDocuments({ user: req.params.id });

    res.json({ user, plans, recentLogs, progress, chatCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/users/:id/ban", async (req, res) => {
  try {
    const { ban, reason } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { isBanned: !!ban }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    await audit(req.user._id, ban ? "ban_user" : "unban_user", "User", user._id, { reason });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── PLAN MANAGEMENT & OVERRIDE ───────────────────────────────────────────────
router.get("/plans", async (req, res) => {
  try {
    const { userId, flagged, page = 1, limit = 20 } = req.query;
    const query = {};
    if (userId) query.user = userId;
    if (flagged === "true") query.isFlagged = true;

    const total = await Plan.countDocuments(query);
    const plans = await Plan.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ plans, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/plans/:id", async (req, res) => {
  try {
    const { diet, workout, isFlagged, flagReason } = req.body;
    const update = {};
    if (diet !== undefined) update.diet = diet;
    if (workout !== undefined) update.workout = workout;
    if (isFlagged !== undefined) update.isFlagged = isFlagged;
    if (flagReason !== undefined) update.flagReason = flagReason;
    update.isCustom = true;
    update.createdByAdmin = req.user._id;

    const plan = await Plan.findByIdAndUpdate(req.params.id, update, { new: true }).populate("user", "name email");
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    await audit(req.user._id, "override_plan", "Plan", plan._id, { isFlagged, flagReason });
    res.json({ plan });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/plans/custom", async (req, res) => {
  try {
    const { userId, type, goal, diet, workout } = req.body;
    if (!userId || !type) return res.status(400).json({ message: "userId and type required" });

    // Deactivate old plans for this user and type
    await Plan.updateMany({ user: userId, type, active: true }, { active: false });

    const plan = await Plan.create({
      user: userId,
      type,
      goal: goal || "custom",
      diet,
      workout,
      source: "admin",
      isCustom: true,
      createdByAdmin: req.user._id,
    });

    await audit(req.user._id, "create_custom_plan", "Plan", plan._id, { userId, type });
    res.status(201).json({ plan });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── MODERATION — IMAGES ──────────────────────────────────────────────────────
router.get("/moderation/images", async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const total = await WeeklyProgress.countDocuments({ "photoUrls.front": { $exists: true } });
    const entries = await WeeklyProgress.find({ "photoUrls.front": { $exists: true } })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ entries, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete("/moderation/images/:progressId", async (req, res) => {
  try {
    const entry = await WeeklyProgress.findById(req.params.progressId);
    if (!entry) return res.status(404).json({ message: "Entry not found" });

    // Delete physical files
    const uploadDir = path.join(process.cwd(), "uploads");
    for (const key of ["front", "back", "left", "right"]) {
      if (entry.photoUrls?.[key]) {
        const fname = entry.photoUrls[key].replace("/uploads/", "");
        const fpath = path.join(uploadDir, fname);
        if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
      }
    }

    entry.photoUrls = {};
    await entry.save();
    await audit(req.user._id, "delete_progress_photos", "WeeklyProgress", entry._id, {});
    res.json({ message: "Photos deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── MODERATION — CHAT ────────────────────────────────────────────────────────
router.get("/moderation/chat", async (req, res) => {
  try {
    const { userId, flagged, page = 1, limit = 50 } = req.query;
    const query = {};
    if (userId) query.user = userId;
    if (flagged === "true") query.isFlagged = true;

    const total = await ChatMessage.countDocuments(query);
    const messages = await ChatMessage.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ messages, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/moderation/chat/:id/flag", async (req, res) => {
  try {
    const { flag, reason } = req.body;
    const msg = await ChatMessage.findByIdAndUpdate(
      req.params.id,
      { isFlagged: !!flag, flagReason: reason || "" },
      { new: true }
    );
    if (!msg) return res.status(404).json({ message: "Message not found" });
    await audit(req.user._id, flag ? "flag_chat" : "unflag_chat", "ChatMessage", msg._id, { reason });
    res.json({ message: msg });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── PROMPT TEMPLATES ─────────────────────────────────────────────────────────
router.get("/prompts", async (req, res) => {
  try {
    const templates = await PromptTemplate.find();
    res.json({ templates });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/prompts/:type", async (req, res) => {
  try {
    const { systemPrompt, title } = req.body;
    const tpl = await PromptTemplate.findOneAndUpdate(
      { type: req.params.type },
      { systemPrompt, title, updatedBy: req.user._id },
      { new: true, upsert: true }
    );
    await audit(req.user._id, "update_prompt_template", "PromptTemplate", tpl._id, { type: req.params.type });
    res.json({ template: tpl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── SYSTEM LOGS ──────────────────────────────────────────────────────────────
router.get("/logs", async (req, res) => {
  try {
    const { type = "admin", page = 1, limit = 50 } = req.query;
    if (type === "ai") {
      const total = await AILog.countDocuments();
      const logs = await AILog.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));
      return res.json({ logs, total });
    }
    const total = await AdminLog.countDocuments();
    const logs = await AdminLog.find()
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({ logs, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── COACH INBOX ───────────────────────────────────────────────────────────────

// List all users who have at least one chat message, with latest message preview
router.get("/coach/users", async (req, res) => {
  try {
    const { search } = req.query;

    // Aggregate: group by user, grab the latest message + count
    const pipeline = [
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: "$user",
          lastMessage: { $first: "$content" },
          lastRole: { $first: "$role" },
          lastAt: { $first: "$createdAt" },
          totalMessages: { $sum: 1 },
          hasUnread: {
            $first: {
              $cond: [{ $eq: ["$role", "user"] }, true, false],
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $sort: { lastAt: -1 } },
    ];

    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "user.name": new RegExp(search, "i") },
            { "user.email": new RegExp(search, "i") },
          ],
        },
      });
    }

    const results = await ChatMessage.aggregate(pipeline);
    res.json({ users: results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Full chat history for a specific user (coach view)
router.get("/coach/chat/:userId", async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const messages = await ChatMessage.find({ user: req.params.userId })
      .sort({ createdAt: 1 })
      .populate("coachId", "name email");

    res.json({ user, messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send a coach reply to a user
router.post("/coach/reply/:userId", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "content is required" });
    }

    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const msg = await ChatMessage.create({
      user: req.params.userId,
      role: "coach",
      content: content.trim(),
      coachId: req.user._id,
    });

    const populated = await msg.populate("coachId", "name email");

    await audit(req.user._id, "coach_reply", "ChatMessage", msg._id, {
      userId: req.params.userId,
      preview: content.slice(0, 80),
    });

    res.status(201).json({ message: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

