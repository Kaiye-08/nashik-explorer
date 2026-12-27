const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const SECRET = "x".repeat(40);
const setEnv = () => { process.env.AUTH_SECRET = SECRET; process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com"; };
const clearEnv = () => { for (const k of ["AUTH_SECRET", "GOOGLE_CLIENT_ID", "ADMIN_EMAILS"]) delete process.env[k]; };

const session = require("../services/session");
const user = { _id: "507f1f77bcf86cd799439011", tokenVersion: 3, email: "Owner@Example.com", emailVerified: true, name: "Owner", picture: "https://x/y.png", googleId: "g-1", trip: ["a"] };

test("a session token round-trips and carries the token version", () => {
    setEnv();
    const parsed = session.verifySession(session.signSession(user));
    assert.equal(parsed.userId, user._id);
    assert.equal(parsed.version, 3);
    assert.ok(parsed.issuedAt > 0);
    clearEnv();
});

test("sign-in needs both a long enough secret and a Google client id", () => {
    clearEnv();
    assert.equal(session.isConfigured(), false);
    process.env.AUTH_SECRET = "short";
    process.env.GOOGLE_CLIENT_ID = "id";
    assert.equal(session.isConfigured(), false); // secret under 32 characters
    process.env.AUTH_SECRET = SECRET;
    assert.equal(session.isConfigured(), true);
    delete process.env.GOOGLE_CLIENT_ID;
    assert.equal(session.isConfigured(), false);
    clearEnv();
});

test("expired, tampered, wrongly signed and forged tokens are all rejected", () => {
    setEnv();
    const base = { algorithm: "HS256", subject: user._id, issuer: "nashik-explorer", audience: "nashik-explorer-web" };

    assert.equal(session.verifySession(jwt.sign({ v: 0 }, SECRET, { ...base, expiresIn: -10 })), null, "expired");
    assert.equal(session.verifySession(jwt.sign({ v: 0 }, "y".repeat(40), { ...base, expiresIn: "1d" })), null, "wrong secret");
    assert.equal(session.verifySession(jwt.sign({ v: 0 }, SECRET, { ...base, issuer: "someone-else", expiresIn: "1d" })), null, "wrong issuer");
    assert.equal(session.verifySession(jwt.sign({ v: 0 }, SECRET, { ...base, audience: "other-app", expiresIn: "1d" })), null, "wrong audience");
    assert.equal(session.verifySession(jwt.sign({ v: 0 }, SECRET, { ...base, algorithm: "HS512", expiresIn: "1d" })), null, "other algorithm");

    // the classic attack: an unsigned token claiming to be anybody
    const forged = jwt.sign({ v: 0 }, "", { algorithm: "none", subject: user._id, issuer: "nashik-explorer", audience: "nashik-explorer-web" });
    assert.equal(session.verifySession(forged), null, "alg none");

    const good = session.signSession(user);
    const [h, p, s] = good.split(".");
    const tampered = `${h}.${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url")), sub: "000000000000000000000000" })).toString("base64url")}.${s}`;
    assert.equal(session.verifySession(tampered), null, "tampered payload");

    assert.equal(session.verifySession("not.a.token"), null);
    assert.equal(session.verifySession(undefined), null);
    assert.equal(session.verifySession(12345), null);
    clearEnv();
});

test("a token missing the version claim is rejected", () => {
    setEnv();
    const noVersion = jwt.sign({}, SECRET, { algorithm: "HS256", subject: user._id, issuer: "nashik-explorer", audience: "nashik-explorer-web", expiresIn: "1d" });
    assert.equal(session.verifySession(noVersion), null);
    clearEnv();
});

test("tokens older than a day ask to be refreshed, fresh ones don't", () => {
    const now = Date.now();
    assert.equal(session.needsRefresh(now / 1000 - 60, now), false);
    assert.equal(session.needsRefresh(now / 1000 - 23 * 3600, now), false);
    assert.equal(session.needsRefresh(now / 1000 - 25 * 3600, now), true);
});

test("admin emails: case-insensitive, trimmed, and the email must be verified", () => {
    process.env.ADMIN_EMAILS = " Owner@Example.com , uncle@example.com ,";
    assert.deepEqual(session.adminEmails(), ["owner@example.com", "uncle@example.com"]);
    assert.equal(session.isAdminUser(user), true);
    assert.equal(session.isAdminUser({ ...user, emailVerified: false }), false);
    assert.equal(session.isAdminUser({ ...user, email: "stranger@example.com" }), false);
    assert.equal(session.isAdminUser(null), false);
    delete process.env.ADMIN_EMAILS;
    assert.equal(session.isAdminUser(user), false);
});

test("the browser only ever sees safe user fields", () => {
    process.env.ADMIN_EMAILS = "owner@example.com";
    const shown = session.publicUser(user);
    assert.deepEqual(Object.keys(shown).sort(), ["email", "id", "isAdmin", "name", "picture"]);
    assert.equal(shown.isAdmin, true);
    assert.doesNotMatch(JSON.stringify(shown), /g-1|tokenVersion|trip/);
    assert.equal(session.publicUser({ _id: "1", email: "a@b.c" }).name, "a@b.c"); // falls back to email
    delete process.env.ADMIN_EMAILS;
});
