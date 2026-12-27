const express = require("express");
const rateLimit = require("../middleware/rateLimit");
const adminAuth = require("../middleware/adminAuth");
const { getDashboard } = require("../controllers/adminController");

const router = express.Router();

// Limit guesses at the token (counted before the token check runs).
const adminLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 60,
    message: "Too many attempts. Please wait a few minutes."
});

router.get("/dashboard", adminLimiter, adminAuth, getDashboard);

module.exports = router;
