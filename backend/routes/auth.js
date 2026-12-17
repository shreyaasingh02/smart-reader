const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const isHash = (value) => /^\$2[aby]\$/.test(value || "");
const makeToken = (user) => jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const publicUser = (user) => ({ _id: user._id, name: user.name, email: user.email });

router.post("/signup", async (req, res) => {
    try {
        const name = (req.body.name || "").trim();
        const email = (req.body.email || "").trim().toLowerCase();
        const password = req.body.password || "";

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const user = await new User({ name, email, password: await bcrypt.hash(password, 10) }).save();

        // Log the new reader in straight away
        res.status(201).json({ message: "User registered successfully", token: makeToken(user), user: publicUser(user) });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This email is already registered" });
        }
        console.log("Signup problem:", error.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = (req.body.email || "").trim();
        const password = req.body.password || "";

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        // Old accounts may have been saved with the email exactly as typed, so try both
        const user = (await User.findOne({ email })) || (await User.findOne({ email: email.toLowerCase() }));

        let ok = false;
        if (user) {
            if (isHash(user.password)) {
                ok = await bcrypt.compare(password, user.password);
            } else if (user.password === password) {
                // Old account with a plain-text password: accept once, then store it safely
                ok = true;
                user.password = await bcrypt.hash(password, 10);
                await user.save();
            }
        }

        if (!ok) {
            return res.status(401).json({ message: "Wrong email or password" });
        }

        res.status(200).json({ message: "Login successful", token: makeToken(user), user: publicUser(user) });
    } catch (error) {
        console.log("Login problem:", error.message);
        res.status(500).json({ message: "Something went wrong" });
    }
});

router.get("/verify", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ valid: true, user });
    } catch (error) {
        console.log("Verification error:", error.message);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
