const PlaceEvent = require("../models/PlaceEvent");
const { getSnapshot, DAY_MS } = require("../services/statsService");
const { fillDailySeries } = require("../services/popularity");

const EVENT_TYPES = ["view", "directions", "stay"];
const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

// A repeat view/click by the same visitor inside this window is ignored.
const DEDUPE_MS = { view: 30 * 60 * 1000, directions: 5 * 60 * 1000, stay: 5 * 60 * 1000 };

const indiaDay = (date) =>
    new Date(date.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const trackEvent = async (req, res) => {
    try {
        const { slug, type, visitorId } = req.body || {};

        if (
            typeof slug !== "string" || slug.length > 100 ||
            !EVENT_TYPES.includes(type) ||
            typeof visitorId !== "string" || !VISITOR_ID_PATTERN.test(visitorId)
        ) {
            return res.status(400).json({ message: "Invalid event" });
        }

        const { places } = await getSnapshot();

        if (!places.some((place) => place.slug === slug)) {
            return res.status(404).json({ message: "Unknown place" });
        }

        const alreadyCounted = await PlaceEvent.exists({
            slug,
            type,
            visitorId,
            createdAt: { $gte: new Date(Date.now() - DEDUPE_MS[type]) }
        });

        if (!alreadyCounted) {
            await PlaceEvent.create({ slug, type, visitorId });
        }

        res.status(202).json({ ok: true });
    } catch (error) {
        console.error("Error tracking event: ", error);
        res.status(500).json({ message: "Failed to record event" });
    }
};

const getOverview = async (req, res) => {
    try {
        const { scored, meta, generatedAt } = await getSnapshot();

        const mostPopular = scored
            .filter((item) => item.popularityScore !== null)
            .slice(0, 6);

        const trending = scored
            .filter((item) => item.trending)
            .sort((a, b) => (b.views7 - b.viewsPrev7) - (a.views7 - a.viewsPrev7))
            .slice(0, 6);

        res.status(200).json({ generatedAt, meta, mostPopular, trending, places: scored });
    } catch (error) {
        console.error("Error building stats overview: ", error);
        res.status(500).json({ message: "Failed to load stats" });
    }
};

const getPlaceStats = async (req, res) => {
    try {
        const { scored, meta } = await getSnapshot();
        const item = scored.find((entry) => entry.slug === req.params.slug);

        if (!item) {
            return res.status(404).json({ message: "Place not found" });
        }

        const now = new Date();
        const rows = await PlaceEvent.aggregate([
            {
                $match: {
                    slug: item.slug,
                    type: "view",
                    createdAt: { $gte: new Date(now.getTime() - 30 * DAY_MS) }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" }
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        res.status(200).json({
            ...item,
            totalRanked: scored.filter((entry) => entry.popularityScore !== null).length,
            meta,
            daily: fillDailySeries(rows, 30, now, indiaDay)
        });
    } catch (error) {
        console.error("Error loading place stats: ", error);
        res.status(500).json({ message: "Failed to load stats" });
    }
};

module.exports = { trackEvent, getOverview, getPlaceStats };
