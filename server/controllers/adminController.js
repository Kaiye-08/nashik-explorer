const PlaceEvent = require("../models/PlaceEvent");
const { getSnapshot, DAY_MS } = require("../services/statsService");
const { fillDailySeries } = require("../services/popularity");

const indiaDay = (date) =>
    new Date(date.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const getDashboard = async (req, res) => {
    try {
        const now = new Date();
        const since30 = new Date(now.getTime() - 30 * DAY_MS);

        const [snapshot, uniqueRows, dailyRows] = await Promise.all([
            getSnapshot(),
            PlaceEvent.aggregate([
                { $match: { type: "view", createdAt: { $gte: since30 } } },
                { $group: { _id: "$visitorId" } },
                { $count: "visitors" }
            ]),
            PlaceEvent.aggregate([
                { $match: { type: "view", createdAt: { $gte: since30 } } },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        const places = snapshot.scored;
        const sum = (key) => places.reduce((total, place) => total + (place[key] || 0), 0);

        const views7 = sum("views7");
        const viewsPrev7 = sum("viewsPrev7");

        res.status(200).json({
            generatedAt: snapshot.generatedAt,
            meta: snapshot.meta,
            totals: {
                places: places.length,
                ratedPlaces: places.filter((place) => place.googleRating !== null).length,
                views7,
                viewsPrev7,
                growthPercent: viewsPrev7 >= 5 ? Math.round(((views7 - viewsPrev7) / viewsPrev7) * 100) : null,
                views30: sum("views30"),
                directionClicks30: sum("directionClicks30"),
                stayClicks30: sum("stayClicks30"),
                uniqueVisitors30: uniqueRows[0]?.visitors || 0
            },
            daily: fillDailySeries(dailyRows, 30, now, indiaDay),
            places
        });
    } catch (error) {
        console.error("Error building admin dashboard: ", error);
        res.status(500).json({ message: "Failed to load the dashboard" });
    }
};

module.exports = { getDashboard };
