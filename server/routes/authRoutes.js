const express = require("express");
const rateLimit = require("../middleware/rateLimit");
const { googleSignIn } = require("../controllers/authController");

const router = express.Router();

const signInLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 30,
    message: "Too many sign-in attempts. Please wait a few minutes and try again."
});

router.post("/google", signInLimiter, googleSignIn);

module.exports = router;
