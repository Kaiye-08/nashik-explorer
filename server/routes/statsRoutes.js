const express = require("express");
const rateLimit = require("../middleware/rateLimit");

const { trackEvent, getOverview, getPlaceStats } = require("../controllers/statsController");

const router = express.Router();

const eventLimiter = rateLimit({ windowMs: 60 * 1000, max: 60 });

router.post("/event", eventLimiter, trackEvent);
router.get("/overview", getOverview);
router.get("/places/:slug", getPlaceStats);

module.exports = router;
