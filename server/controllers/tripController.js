const User = require("../models/User");

const MAX_TRIP = 15; // keep in step with client/src/lib/trip.js
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,99}$/;

const getTrip = (req, res) => {
    res.status(200).json({ slugs: req.user.trip || [] });
};

const putTrip = async (req, res) => {
    try {
        const slugs = req.body?.slugs;

        if (
            !Array.isArray(slugs) ||
            slugs.length > MAX_TRIP * 2 ||
            !slugs.every((slug) => typeof slug === "string" && SLUG_PATTERN.test(slug))
        ) {
            return res.status(400).json({ message: "Invalid trip." });
        }

        const trip = [...new Set(slugs)].slice(0, MAX_TRIP);

        await User.updateOne({ _id: req.user._id }, { $set: { trip } });

        res.status(200).json({ slugs: trip });
    } catch (error) {
        console.error("Error saving trip: ", error.message);
        res.status(500).json({ message: "Couldn't save your trip. Please try again." });
    }
};

module.exports = { getTrip, putTrip, MAX_TRIP };
