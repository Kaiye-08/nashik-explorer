const Place = require("../models/Place");
const PlaceEvent = require("../models/PlaceEvent");
const { computePopularity } = require("./popularity");

const DAY_MS = 24 * 60 * 60 * 1000;
const CACHE_MS = 60 * 1000;

let cache = { at: 0, value: null };

const loadActivity = async (now) => {
    const since30 = new Date(now.getTime() - 30 * DAY_MS);
    const since14 = new Date(now.getTime() - 14 * DAY_MS);
    const since7 = new Date(now.getTime() - 7 * DAY_MS);

    const rows = await PlaceEvent.aggregate([
        { $match: { createdAt: { $gte: since30 } } },
        {
            $group: {
                _id: { slug: "$slug", type: "$type" },
                count30: { $sum: 1 },
                count7: { $sum: { $cond: [{ $gte: ["$createdAt", since7] }, 1, 0] } },
                countPrev7: {
                    $sum: {
                        $cond: [
                            { $and: [{ $gte: ["$createdAt", since14] }, { $lt: ["$createdAt", since7] }] },
                            1,
                            0
                        ]
                    }
                }
            }
        }
    ]);

    const activity = {};

    for (const row of rows) {
        const { slug, type } = row._id;
        const entry = (activity[slug] ||= {
            views7: 0, viewsPrev7: 0, views30: 0, directions30: 0, stay30: 0
        });

        if (type === "view") {
            entry.views7 = row.count7;
            entry.viewsPrev7 = row.countPrev7;
            entry.views30 = row.count30;
        } else if (type === "directions") {
            entry.directions30 = row.count30;
        } else if (type === "stay") {
            entry.stay30 = row.count30;
        }
    }

    return activity;
};

// Everything the stats endpoints and the AI planner need, cached for a minute.
const getSnapshot = async () => {
    if (cache.value && Date.now() - cache.at < CACHE_MS) {
        return cache.value;
    }

    const now = new Date();
    const [places, activity] = await Promise.all([
        Place.find().lean(),
        loadActivity(now)
    ]);

    const { places: scored, meta } = computePopularity(places, activity);

    const value = { places, scored, meta, generatedAt: now.toISOString() };
    cache = { at: Date.now(), value };

    return value;
};

module.exports = { getSnapshot, DAY_MS };
