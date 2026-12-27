const test = require("node:test");
const assert = require("node:assert/strict");
const { computePopularity, fillDailySeries } = require("../services/popularity");

const place = (slug, extra = {}) => ({ slug, name: slug.toUpperCase(), category: "Religious", images: [], ...extra });

test("no data at all gives null scores and no badges", () => {
    const { places, meta } = computePopularity([place("a"), place("b")], {});
    assert.equal(places[0].popularityScore, null);
    assert.equal(places[0].rank, null);
    assert.deepEqual(places[0].badges, []);
    assert.equal(meta.usesGoogleData, false);
    assert.equal(meta.usesSiteData, false);
});

test("site-only data ranks by activity", () => {
    const activity = {
        a: { views30: 100, views7: 40, viewsPrev7: 10 },
        b: { views30: 25 }
    };
    const { places } = computePopularity([place("a"), place("b")], activity);
    assert.equal(places[0].slug, "a");
    assert.equal(places[0].popularityScore, 100);
    assert.equal(places[1].popularityScore, 50); // sqrt(25/100) = 0.5
    assert.equal(places[0].trending, true);
    assert.deepEqual(places[0].badges, ["popular", "trending"]);
    assert.equal(places[0].growthPercent, 300);
});

test("google-only data: many good reviews beat a tiny perfect score", () => {
    const places = [
        place("big", { googleRating: 4.6, googleReviewCount: 20000 }),
        place("tiny", { googleRating: 5.0, googleReviewCount: 3 })
    ];
    const result = computePopularity(places, {});
    assert.equal(result.places[0].slug, "big");
    assert.equal(result.places[0].popularityScore, 100);
    assert.ok(result.places[1].popularityScore < 30);
    assert.equal(result.meta.siteWeight, 0);
});

test("site weight grows with traffic but is capped", () => {
    const places = [
        place("a", { googleRating: 4.5, googleReviewCount: 1000 }),
        place("b", { googleRating: 4.5, googleReviewCount: 1000 })
    ];
    const low = computePopularity(places, { a: { views30: 100 } });
    const high = computePopularity(places, { a: { views30: 100000 } });
    assert.ok(low.meta.siteWeight < high.meta.siteWeight);
    assert.equal(high.meta.siteWeight, 0.7);
});

test("direction and stay clicks count more than views", () => {
    const { places } = computePopularity([place("a"), place("b")], {
        a: { views30: 20 },
        b: { views30: 10, directions30: 4, stay30: 2 } // 10 + 12 + 6 = 28 vs 20
    });
    assert.equal(places[0].slug, "b");
});

test("trending needs a minimum number of views", () => {
    const { places } = computePopularity([place("a")], { a: { views30: 4, views7: 4, viewsPrev7: 0 } });
    assert.equal(places[0].trending, false);
});

test("fillDailySeries returns one entry per day, oldest first", () => {
    const now = new Date("2026-12-13T06:00:00Z");
    const fmt = (d) => d.toISOString().slice(0, 10);
    const series = fillDailySeries([{ _id: "2026-12-13", count: 4 }, { _id: "2026-12-11", count: 2 }], 3, now, fmt);
    assert.deepEqual(series, [
        { date: "2026-12-11", views: 2 },
        { date: "2026-12-12", views: 0 },
        { date: "2026-12-13", views: 4 }
    ]);
});

test("too little site activity is not enough to rank anything", () => {
    // one test visit must not turn into "100/100"
    const { places, meta } = computePopularity([place("a"), place("b")], { a: { views30: 1, views7: 1 } });
    assert.equal(places[0].popularityScore, null);
    assert.equal(places[1].popularityScore, null);
    assert.equal(meta.usesSiteData, false);
});

test("a place nobody visited stays unranked instead of scoring 0", () => {
    const { places } = computePopularity([place("a"), place("b"), place("c")], {
        a: { views30: 60 },
        b: { views30: 15 }
    });
    const byslug = Object.fromEntries(places.map((p) => [p.slug, p]));
    assert.ok(byslug.a.popularityScore > byslug.b.popularityScore);
    assert.equal(byslug.c.popularityScore, null);
    assert.equal(byslug.c.rank, null);
    assert.deepEqual(byslug.c.badges, []);
});
