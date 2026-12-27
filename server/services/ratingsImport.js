// Pure helpers for importing hand-entered Google ratings (no network, no database).

const toNumber = (value) => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
        // people often type "12,345" or "4.6 "
        const cleaned = value.replace(/[,\s]/g, "");
        return cleaned === "" ? NaN : Number(cleaned);
    }
    return NaN;
};

/**
 * @param {Object} data       Parsed contents of data/googleRatings.json
 * @param {string[]} knownSlugs Slugs that exist in the database
 * @returns {{ valid: Array, skipped: string[], problems: string[], asOf: Date }}
 */
const parseRatings = (data, knownSlugs) => {
    const valid = [];
    const skipped = [];
    const problems = [];
    const known = new Set(knownSlugs);

    let asOf = new Date(data?.asOf);

    if (Number.isNaN(asOf.getTime())) {
        asOf = new Date();
        problems.push('"asOf" is missing or not a date like 2026-12-17, so today\'s date was used.');
    }

    const entries = Object.entries(data?.ratings || {});

    for (const [slug, entry] of entries) {
        if (!known.has(slug)) {
            problems.push(`${slug}: no place with this slug in the database (typo?).`);
            continue;
        }

        const rawRating = entry?.rating;
        const rawReviews = entry?.reviews;

        if ((rawRating === null || rawRating === undefined || rawRating === "") &&
            (rawReviews === null || rawReviews === undefined || rawReviews === "")) {
            skipped.push(slug);
            continue;
        }

        const rating = toNumber(rawRating);
        const reviews = toNumber(rawReviews);

        if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
            problems.push(`${slug}: rating must be a number from 1 to 5 (got ${JSON.stringify(rawRating)}).`);
            continue;
        }

        if (!Number.isInteger(reviews) || reviews < 1) {
            problems.push(`${slug}: reviews must be a whole number of 1 or more (got ${JSON.stringify(rawReviews)}).`);
            continue;
        }

        valid.push({ slug, rating: Math.round(rating * 10) / 10, reviews });
    }

    return { valid, skipped, problems, asOf };
};

module.exports = { parseRatings };
