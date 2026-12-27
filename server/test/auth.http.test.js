const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { makeFakeUser } = require("../test-support/fakeUser");

const SECRET = "s".repeat(48);
const CLIENT_ID = "test-client.apps.googleusercontent.com";

// ---- stand-ins for the database, Google, and the stats code the admin route uses
const stub = (rel, exports) => { const p = require.resolve("../" + rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
const fakeUser = makeFakeUser();
stub("models/User.js", fakeUser);
stub("models/PlaceEvent.js", { aggregate: async (pipeline) => (pipeline.at(-1).$count ? [{ visitors: 1 }] : []) });
stub("services/statsService.js", { DAY_MS: 86400000, getSnapshot: async () => ({ places: [], scored: [], meta: {}, generatedAt: "now" }) });

// Google "verifies" credentials of the form  ok:<email>:<googleId>[:unverified] ; anything else is rejected.
let verifyCalls = 0;
stub("services/googleVerify.js", {
    verifyGoogleCredential: async (credential) => {
        verifyCalls += 1;
        const [tag, email, googleId, flag] = credential.split(":");
        if (tag !== "ok") throw new Error("Wrong number of segments in token");
        return { googleId, email, emailVerified: flag !== "unverified", name: email.split("@")[0], picture: "https://lh3.googleusercontent.com/a/photo" };
    }
});

const express = require("express");
const cors = require("cors");
const app = express();
app.set("trust proxy", 1);
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/me", require("../routes/userRoutes"));
app.use("/api/admin", require("../routes/adminRoutes"));

let server; let base;
test.before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());

const setup = () => {
    process.env.AUTH_SECRET = SECRET; process.env.GOOGLE_CLIENT_ID = CLIENT_ID;
    process.env.ADMIN_EMAILS = "owner@example.com"; delete process.env.ADMIN_TOKEN;
};
const call = (method, url, { token, body, headers } = {}) => fetch(base + url, {
    method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
});
const credential = (email, id) => `ok:${email}:${id}:${"x".repeat(24)}`;
const signIn = async (email, id) => { const r = await call("POST", "/api/auth/google", { body: { credential: credential(email, id) } }); return { status: r.status, ...(await r.json()) }; };

test("sign-in is off (503) until the secret and client id are configured", async () => {
    for (const k of ["AUTH_SECRET", "GOOGLE_CLIENT_ID"]) delete process.env[k];
    assert.equal((await call("POST", "/api/auth/google", { body: { credential: credential("a@b.co", "1") } })).status, 503);
    assert.equal((await call("GET", "/api/me")).status, 503);
    assert.equal(verifyCalls, 0, "must not even contact Google when unconfigured");
    setup();
});

test("bad input and bad credentials are rejected without leaking details", async () => {
    setup();
    for (const body of [undefined, {}, { credential: 42 }, { credential: "short" }, { credential: "x".repeat(5000) }]) {
        assert.equal((await call("POST", "/api/auth/google", { body })).status, 400, JSON.stringify(body)?.slice(0, 40));
    }
    const forged = await call("POST", "/api/auth/google", { body: { credential: "forged-token-that-google-would-reject-xx" } });
    assert.equal(forged.status, 401);
    assert.doesNotMatch(JSON.stringify(await forged.json()), /segments|token that/i);

    const unverified = await call("POST", "/api/auth/google", { body: { credential: `ok:eve@example.com:eve:unverified:${"x".repeat(24)}` } });
    assert.equal(unverified.status, 403);
    assert.equal([...fakeUser.docs.values()].some((d) => d.email === "eve@example.com"), false, "no account for an unverified email");
});

test("signing in creates an account once, and returns only safe fields", async () => {
    setup();
    const first = await signIn("alice@example.com", "g-alice");
    assert.equal(first.status, 200);
    assert.deepEqual(Object.keys(first.user).sort(), ["email", "id", "isAdmin", "name", "picture"]);
    assert.equal(first.user.isAdmin, false);
    assert.equal(first.user.email, "alice@example.com");
    assert.doesNotMatch(JSON.stringify(first), /g-alice/, "Google id never goes to the browser");

    const again = await signIn("alice@example.com", "g-alice");
    assert.equal(again.user.id, first.user.id, "same person, same account");
    assert.equal([...fakeUser.docs.values()].filter((d) => d.googleId === "g-alice").length, 1);

    const owner = await signIn("owner@example.com", "g-owner");
    assert.equal(owner.user.isAdmin, true);
});

test("two simultaneous first sign-ins don't fail (duplicate-key retry)", async () => {
    setup();
    fakeUser.failNextUpsertWithDuplicateKey = true;
    const result = await signIn("race@example.com", "g-race");
    assert.equal(result.status, 200);
    assert.equal([...fakeUser.docs.values()].filter((d) => d.googleId === "g-race").length, 1);
});

test("/api/me: needs a valid token; refreshes old tokens; never refreshes fresh ones", async () => {
    setup();
    const { token, user } = await signIn("bob@example.com", "g-bob");

    assert.equal((await call("GET", "/api/me")).status, 401);
    assert.equal((await call("GET", "/api/me", { token: "garbage" })).status, 401);
    assert.equal((await call("GET", "/api/me", { headers: { authorization: "Basic abc" } })).status, 401);

    const fresh = await (await call("GET", "/api/me", { token })).json();
    assert.equal(fresh.user.email, "bob@example.com");
    assert.equal(fresh.token, undefined);

    const old = jwt.sign({ v: 0, iat: Math.floor(Date.now() / 1000) - 2 * 86400 }, SECRET, { algorithm: "HS256", subject: user.id, issuer: "nashik-explorer", audience: "nashik-explorer-web", expiresIn: "7d" });
    const refreshed = await (await call("GET", "/api/me", { token: old })).json();
    assert.ok(refreshed.token, "an old but valid token gets a fresh one");
    assert.equal((await call("GET", "/api/me", { token: refreshed.token })).status, 200);
});

test("a validly signed token for an account that doesn't exist is rejected", async () => {
    setup();
    const ghost = jwt.sign({ v: 0 }, SECRET, { algorithm: "HS256", subject: "507f1f77bcf86cd799439099", issuer: "nashik-explorer", audience: "nashik-explorer-web", expiresIn: "1d" });
    assert.equal((await call("GET", "/api/me", { token: ghost })).status, 401);
    const notAnId = jwt.sign({ v: 0 }, SECRET, { algorithm: "HS256", subject: "'; drop table", issuer: "nashik-explorer", audience: "nashik-explorer-web", expiresIn: "1d" });
    assert.equal((await call("GET", "/api/me", { token: notAnId })).status, 401);
});

test("saved trips: validated, de-duplicated, capped, and private to each person", async () => {
    setup();
    const alice = await signIn("alice@example.com", "g-alice");
    const bob = await signIn("bob@example.com", "g-bob");

    assert.deepEqual((await (await call("GET", "/api/me/trip", { token: alice.token })).json()).slugs, []);

    const saved = await call("PUT", "/api/me/trip", { token: alice.token, body: { slugs: ["ramkund", "sula-vineyards", "ramkund"] } });
    assert.equal(saved.status, 200);
    assert.deepEqual((await saved.json()).slugs, ["ramkund", "sula-vineyards"]);
    assert.deepEqual((await (await call("GET", "/api/me/trip", { token: alice.token })).json()).slugs, ["ramkund", "sula-vineyards"]);
    assert.deepEqual((await (await call("GET", "/api/me/trip", { token: bob.token })).json()).slugs, [], "bob can't see alice's trip");

    const many = Array.from({ length: 25 }, (_, i) => `place-${i}`);
    assert.equal((await (await call("PUT", "/api/me/trip", { token: alice.token, body: { slugs: many } })).json()).slugs.length, 15);

    for (const slugs of ["ramkund", { 0: "a" }, ["../etc/passwd"], ["UPPER"], [42], [null], ["a".repeat(101)], Array.from({ length: 31 }, (_, i) => `p${i}`), ["ok", { $gt: "" }]]) {
        assert.equal((await call("PUT", "/api/me/trip", { token: alice.token, body: { slugs } })).status, 400, JSON.stringify(slugs).slice(0, 50));
    }
    assert.equal((await call("PUT", "/api/me/trip", { body: { slugs: [] } })).status, 401, "must be signed in");
});

test("'sign out everywhere' kills every earlier token but not a fresh sign-in", async () => {
    setup();
    const first = await signIn("carol@example.com", "g-carol");
    const otherDevice = await signIn("carol@example.com", "g-carol");
    assert.equal((await call("GET", "/api/me", { token: otherDevice.token })).status, 200);

    assert.equal((await call("POST", "/api/me/logout-all", { token: first.token })).status, 200);
    assert.equal((await call("GET", "/api/me", { token: first.token })).status, 401);
    assert.equal((await call("GET", "/api/me", { token: otherDevice.token })).status, 401);

    const fresh = await signIn("carol@example.com", "g-carol");
    assert.equal((await call("GET", "/api/me", { token: fresh.token })).status, 200);
});

test("deleting the account removes it and its trip; the old token stops working", async () => {
    setup();
    const dave = await signIn("dave@example.com", "g-dave");
    await call("PUT", "/api/me/trip", { token: dave.token, body: { slugs: ["ramkund"] } });

    assert.equal((await call("DELETE", "/api/me", { token: dave.token })).status, 200);
    assert.equal([...fakeUser.docs.values()].some((d) => d.googleId === "g-dave"), false);
    assert.equal((await call("GET", "/api/me", { token: dave.token })).status, 401);

    const back = await signIn("dave@example.com", "g-dave");
    assert.notEqual(back.user.id, dave.user.id, "a brand-new account");
    assert.deepEqual((await (await call("GET", "/api/me/trip", { token: back.token })).json()).slugs, [], "old trip is gone");
});

test("admin dashboard: admin Google account in, ordinary account out, token fallback works", async () => {
    setup();
    const owner = await signIn("owner@example.com", "g-owner");
    const alice = await signIn("alice@example.com", "g-alice");

    assert.equal((await call("GET", "/api/admin/dashboard", { token: owner.token })).status, 200);
    assert.equal((await call("GET", "/api/admin/dashboard", { token: alice.token })).status, 403);
    assert.equal((await call("GET", "/api/admin/dashboard")).status, 401);
    assert.equal((await call("GET", "/api/admin/dashboard", { token: "garbage" })).status, 401);

    // an admin whose account was deleted loses access immediately
    const temp = await signIn("owner@example.com", "g-owner");
    await call("POST", "/api/me/logout-all", { token: temp.token });
    assert.equal((await call("GET", "/api/admin/dashboard", { token: temp.token })).status, 401);

    // shared password still works as a fallback, and a bad one is refused
    process.env.ADMIN_TOKEN = "shared-password-1";
    assert.equal((await call("GET", "/api/admin/dashboard", { headers: { "x-admin-token": "shared-password-1" } })).status, 200);
    assert.equal((await call("GET", "/api/admin/dashboard", { headers: { "x-admin-token": "wrong-password-xx" } })).status, 401);
    // a bad session plus the right password is fine (e.g. stale token in the browser)
    assert.equal((await call("GET", "/api/admin/dashboard", { token: "stale", headers: { "x-admin-token": "shared-password-1" } })).status, 200);
    // an ordinary signed-in person can't get in by being signed in
    assert.equal((await call("GET", "/api/admin/dashboard", { token: alice.token })).status, 403);
    delete process.env.ADMIN_TOKEN;
});

test("admin dashboard is off (503) when neither accounts nor a token are configured", async () => {
    setup();
    delete process.env.ADMIN_EMAILS; delete process.env.ADMIN_TOKEN;
    assert.equal((await call("GET", "/api/admin/dashboard")).status, 503);
    process.env.ADMIN_EMAILS = "owner@example.com";
    assert.equal((await call("GET", "/api/admin/dashboard")).status, 401, "accounts configured: ask for sign-in, not 503");
});

test("the browser's CORS preflight allows the Authorization header", async () => {
    const pre = await fetch(base + "/api/me/trip", { method: "OPTIONS", headers: { Origin: "https://site.example", "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "authorization,content-type" } });
    assert.match(pre.headers.get("access-control-allow-headers") || "", /authorization/i);
    assert.match(pre.headers.get("access-control-allow-methods") || "", /PUT/);
});

test("sign-in attempts are rate limited", async () => {
    setup();
    let last;
    for (let i = 0; i < 40; i += 1) last = (await call("POST", "/api/auth/google", { body: {} })).status;
    assert.equal(last, 429);
});
