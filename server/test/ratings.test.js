const test = require("node:test");
const assert = require("node:assert/strict");
const { parseRatings } = require("../services/ratingsImport");

const slugs = ["ramkund", "sula-vineyards", "panchavati"];

test("valid entries are imported, blanks are skipped", () => {
    const result = parseRatings({
        asOf: "2026-12-17",
        ratings: {
            ramkund: { rating: 4.6, reviews: 12345 },
            "sula-vineyards": { rating: null, reviews: null },
            panchavati: { rating: "4.4", reviews: "8,200" } // typed as text with a comma
        }
    }, slugs);

    assert.deepEqual(result.valid, [
        { slug: "ramkund", rating: 4.6, reviews: 12345 },
        { slug: "panchavati", rating: 4.4, reviews: 8200 }
    ]);
    assert.deepEqual(result.skipped, ["sula-vineyards"]);
    assert.deepEqual(result.problems, []);
    assert.equal(result.asOf.toISOString().slice(0, 10), "2026-12-17");
});

test("bad values are reported, not imported", () => {
    const result = parseRatings({
        asOf: "2026-12-17",
        ratings: {
            ramkund: { rating: 9, reviews: 100 },
            "sula-vineyards": { rating: 4.5, reviews: 12.5 },
            panchavati: { rating: 4.5, reviews: null },
            typo: { rating: 4, reviews: 10 }
        }
    }, slugs);

    assert.equal(result.valid.length, 0);
    assert.equal(result.problems.length, 4);
    assert.match(result.problems.join("\n"), /ramkund: rating must be/);
    assert.match(result.problems.join("\n"), /sula-vineyards: reviews must be/);
    assert.match(result.problems.join("\n"), /panchavati: reviews must be/);
    assert.match(result.problems.join("\n"), /typo: no place/);
});

test("rating is rounded to one decimal and a missing date falls back to today", () => {
    const result = parseRatings({ ratings: { ramkund: { rating: 4.64, reviews: 10 } } }, slugs);
    assert.equal(result.valid[0].rating, 4.6);
    assert.match(result.problems[0], /asOf/);
    assert.ok(Math.abs(result.asOf.getTime() - Date.now()) < 5000);
});

test("the shipped template parses with no problems and imports nothing", () => {
    const data = require("../data/googleRatings.json");
    const result = parseRatings(data, Object.keys(data.ratings));
    assert.equal(result.valid.length, 0);
    assert.equal(result.problems.length, 0);
    assert.equal(result.skipped.length, 32);
});
