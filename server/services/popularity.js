// Pure scoring logic: no database or network calls, so it is easy to test.

// How much each kind of visitor action counts towards "site activity".
const EVENT_WEIGHTS = { view: 1, directions: 3, stay: 3 };

// Bayesian shrinkage so a 5.0 rating from 3 reviews doesn't beat 4.6 from 20,000.
const PRIOR_RATING = 4.2;
const PRIOR_WEIGHT = 50;

// Once the site has roughly this much activity in 30 days, own traffic gets its
// maximum share (MAX_SITE_WEIGHT) of the blended score.
const FULL_TRUST_ACTIVITY = 2000;
const MAX_SITE_WEIGHT = 0.7;

// Below this much total activity (views + weighted clicks over 30 days) the site's own numbers
// are too thin to rank anything: one test visit would otherwise make a place "100/100".
const MIN_SITE_ACTIVITY = 30;

const TRENDING_MIN_VIEWS = 5;
const TRENDING_MIN_GROWTH = 1.25;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const siteActivity = (activity = {}) =>
    (activity.views30 || 0) * EVENT_WEIGHTS.view +
    (activity.directions30 || 0) * EVENT_WEIGHTS.directions +
    (activity.stay30 || 0) * EVENT_WEIGHTS.stay;

const googleRaw = (place) => {
    const rating = place.googleRating;
    const count = place.googleReviewCount;

    if (typeof rating !== "number" || typeof count !== "number" || count <= 0) {
        return null;
    }

    const adjusted = (count * rating + PRIOR_WEIGHT * PRIOR_RATING) / (count + PRIOR_WEIGHT);

    return (adjusted / 5) * Math.log10(1 + count);
};

/**
 * @param {Array} places   Place documents (plain objects) with slug, name, category, googleRating, googleReviewCount
 * @param {Object} activity Map of slug -> { views7, viewsPrev7, views30, directions30, stay30 }
 * @returns {{ places: Array, meta: Object }} places sorted by popularity (best first)
 */
const computePopularity = (places, activity = {}) => {
    const rows = places.map((place) => {
        const a = activity[place.slug] || {};
        return {
            place,
            a,
            siteRaw: siteActivity(a),
            gRaw: googleRaw(place)
        };
    });

    const maxSite = Math.max(0, ...rows.map((r) => r.siteRaw));
    const maxGoogle = Math.max(0, ...rows.map((r) => r.gRaw || 0));
    const totalSite = rows.reduce((sum, r) => sum + r.siteRaw, 0);

    const hasSiteData = totalSite >= MIN_SITE_ACTIVITY;
    const hasGoogleData = maxGoogle > 0;

    // The more real visitors the site has, the more weight its own numbers get.
    const siteWeight = !hasGoogleData
        ? 1
        : !hasSiteData
            ? 0
            : clamp(totalSite / FULL_TRUST_ACTIVITY, 0, 1) * MAX_SITE_WEIGHT;

    const scored = rows.map((r) => {
        // sqrt keeps one runaway place from flattening everyone else to ~0.
        // A place nobody has visited gets no site score (unranked), not a 0.
        const siteScore = hasSiteData && r.siteRaw > 0 ? 100 * Math.sqrt(r.siteRaw / maxSite) : null;
        const googleScore = r.gRaw !== null && maxGoogle > 0 ? 100 * (r.gRaw / maxGoogle) : null;

        let score = null;

        if (siteScore !== null && googleScore !== null) {
            score = siteWeight * siteScore + (1 - siteWeight) * googleScore;
        } else if (googleScore !== null) {
            score = googleScore;
        } else if (siteScore !== null) {
            score = siteScore;
        }

        const views7 = r.a.views7 || 0;
        const viewsPrev7 = r.a.viewsPrev7 || 0;
        const trending =
            views7 >= TRENDING_MIN_VIEWS && views7 >= viewsPrev7 * TRENDING_MIN_GROWTH;
        const growthPercent = viewsPrev7 >= TRENDING_MIN_VIEWS
            ? Math.round(((views7 - viewsPrev7) / viewsPrev7) * 100)
            : null;

        return {
            slug: r.place.slug,
            name: r.place.name,
            category: r.place.category,
            image: r.place.images?.[0] || null,
            shortDescription: r.place.shortDescription,
            popularityScore: score === null ? null : Math.round(score),
            views7,
            viewsPrev7,
            views30: r.a.views30 || 0,
            directionClicks30: r.a.directions30 || 0,
            stayClicks30: r.a.stay30 || 0,
            growthPercent,
            trending,
            googleRating: typeof r.place.googleRating === "number" ? r.place.googleRating : null,
            googleReviewCount: typeof r.place.googleReviewCount === "number" ? r.place.googleReviewCount : null
        };
    });

    scored.sort((x, y) => {
        const xs = x.popularityScore ?? -1;
        const ys = y.popularityScore ?? -1;
        if (ys !== xs) return ys - xs;
        return x.name.localeCompare(y.name);
    });

    scored.forEach((item, index) => {
        item.rank = item.popularityScore === null ? null : index + 1;
        item.badges = [];
        if (item.popularityScore !== null && index < 3) item.badges.push("popular");
        if (item.trending) item.badges.push("trending");
    });

    return {
        places: scored,
        meta: {
            usesGoogleData: hasGoogleData,
            usesSiteData: hasSiteData,
            siteWeight: Number(siteWeight.toFixed(2))
        }
    };
};

// Fills gaps so the chart always has one value per day, oldest first.
const fillDailySeries = (rows, days, now = new Date(), formatDay) => {
    const counts = new Map(rows.map((row) => [row._id, row.count]));
    const series = [];

    for (let i = days - 1; i >= 0; i -= 1) {
        const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = formatDay(day);
        series.push({ date: key, views: counts.get(key) || 0 });
    }

    return series;
};

module.exports = {
    EVENT_WEIGHTS,
    computePopularity,
    fillDailySeries
};
