const express = require("express");
const Activity = require("../models/Activity");
const Book = require("../models/Book");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MOODS = ["😴", "😐", "🙂", "😍", "🤯"];

// Frontend calls this every ~30s while the reader is actually reading (tab visible, user active).
router.post("/ping", authMiddleware, async (req, res) => {
    try {
        const { date, bookId } = req.body;
        const seconds = Math.min(60, Math.max(0, Math.round(Number(req.body.seconds) || 0)));
        if (!DATE_RE.test(date || "") || seconds === 0) {
            return res.status(400).json({ message: "Invalid ping" });
        }

        const day = await Activity.findOneAndUpdate(
            { userId: req.userId, date },
            { $inc: { seconds } },
            { upsert: true, new: true }
        );

        if (bookId) {
            await Book.updateOne({ _id: bookId, userId: req.userId }, { $inc: { readSeconds: seconds } });
        }
        res.json({ date: day.date, seconds: day.seconds, pages: day.pages });
    } catch (error) {
        console.log("Activity ping failed:", error);
        res.status(500).json({ message: "Failed to save reading time" });
    }
});


// Save overall website usage time
router.post("/site-time", authMiddleware, async (req, res) => {
  try {
    const { date, seconds } = req.body;

    if (
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isInteger(seconds) ||
      seconds < 1 ||
      seconds > 30
    ) {
      return res.status(400).json({ message: "Invalid date or seconds" });
    }

    const activity = await Activity.findOneAndUpdate(
      { userId: req.userId, date },
      { $inc: { siteSeconds: seconds } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      message: "Website time saved",
      siteSeconds: activity.siteSeconds
    });
  } catch (error) {
    console.error("Failed saving website time:", error);
    res.status(500).json({ message: "Failed to save website time" });
  }
});

// Get lifetime website usage time
router.get("/site-time/total", authMiddleware, async (req, res) => {
  try {
    const records = await Activity.find({ userId: req.userId })
      .select("siteSeconds")
      .lean();

    const total = records.reduce(
      (sum, record) => sum + (record.siteSeconds || 0),
      0
    );

    res.json({ total });
  } catch (error) {
    console.error("Failed fetching website time:", error);
    res.status(500).json({ message: "Failed to fetch website time" });
  }
});

// Last N days (default 120) of activity for the calendars, chart, streaks and plant.
router.get("/", authMiddleware, async (req, res) => {
    try {
        const days = Math.min(400, Math.max(1, parseInt(req.query.days, 10) || 120));
        const from = new Date(Date.now() - (days + 1) * 86400000).toISOString().slice(0, 10);
        const items = await Activity.find({ userId: req.userId, date: { $gte: from } })
            .sort({ date: 1 })
            .select("date seconds pages mood siteSeconds -_id");
        res.json(items);
    } catch (error) {
        console.log("Activity fetch failed:", error);
        res.status(500).json({ message: "Failed to load activity" });
    }
});

router.put("/mood", authMiddleware, async (req, res) => {
    try {
        const { date, mood } = req.body;
        if (!DATE_RE.test(date || "") || !MOODS.includes(mood)) {
            return res.status(400).json({ message: "Invalid mood" });
        }
        await Activity.findOneAndUpdate({ userId: req.userId, date }, { mood }, { upsert: true });
        res.json({ date, mood });
    } catch (error) {
        console.log("Mood save failed:", error);
        res.status(500).json({ message: "Failed to save mood" });
    }
});

module.exports = router;