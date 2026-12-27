const express = require("express");
const rateLimit = require("../middleware/rateLimit");
const { requireAuth } = require("../middleware/auth");
const { me, logoutEverywhere, deleteAccount } = require("../controllers/authController");
const { getTrip, putTrip } = require("../controllers/tripController");

const router = express.Router();

router.use(rateLimit({ windowMs: 60 * 1000, max: 120 }));
router.use(requireAuth);

router.get("/", me);
router.delete("/", deleteAccount);
router.post("/logout-all", logoutEverywhere);
router.get("/trip", getTrip);
router.put("/trip", putTrip);

module.exports = router;
