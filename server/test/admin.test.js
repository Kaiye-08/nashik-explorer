const test = require("node:test");
const assert = require("node:assert/strict");
const adminAuth = require("../middleware/adminAuth");

const run = async (header) => {
    const res = { statusCode: null, body: null };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => { res.body = body; return res; };
    let nextCalled = false;
    await adminAuth({ get: (name) => (name.toLowerCase() === "x-admin-token" ? header : undefined) }, res, () => { nextCalled = true; });
    return { res, nextCalled };
};

test("admin API is off when no token is configured", async () => {
    delete process.env.ADMIN_TOKEN;
    const { res, nextCalled } = await run("anything");
    assert.equal(res.statusCode, 503);
    assert.equal(nextCalled, false);
});

test("admin API is off when the configured token is too short", async () => {
    process.env.ADMIN_TOKEN = "abc";
    assert.equal((await run("abc")).res.statusCode, 503);
    delete process.env.ADMIN_TOKEN;
});

test("wrong or missing token is rejected, right token passes", async () => {
    process.env.ADMIN_TOKEN = "correct-horse-battery";
    assert.equal((await run("wrong-token-value")).res.statusCode, 401);
    assert.equal((await run("")).res.statusCode, 401);
    assert.equal((await run(undefined)).res.statusCode, 401);
    assert.equal((await run("correct-horse-batter")).res.statusCode, 401); // one char short
    const ok = await run("correct-horse-battery");
    assert.equal(ok.nextCalled, true);
    assert.equal(ok.res.statusCode, null);
    delete process.env.ADMIN_TOKEN;
});
