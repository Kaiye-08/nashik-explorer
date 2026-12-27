const express = require("express");
const rateLimit = require("../middleware/rateLimit");

const { chat } = require("../controllers/aiController");

const router = express.Router();

const chatLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 15,
    message: "You're asking a lot of questions! Please wait a few minutes and try again."
});

router.post("/chat", chatLimiter, chat);

module.exports = router;
