const jwt = require("jsonwebtoken");

// Our own sign-in token. After Google proves who someone is, the server hands the browser one of
// these and the browser sends it back with each request. Read lazily because server.js loads
// .env after this file is imported.
const ISSUER = "nashik-explorer";
const AUDIENCE = "nashik-explorer-web";
const SESSION_DAYS = 7;
const REFRESH_AFTER_SECONDS = 24 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

const getSecret = () => {
    const secret = process.env.AUTH_SECRET;
    return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
};

// Sign-in only works when both the secret and the Google client id are set.
const isConfigured = () => Boolean(getSecret() && process.env.GOOGLE_CLIENT_ID);

const signSession = (user) =>
    jwt.sign({ v: user.tokenVersion || 0 }, getSecret(), {
        algorithm: "HS256",
        subject: String(user._id),
        issuer: ISSUER,
        audience: AUDIENCE,
        expiresIn: `${SESSION_DAYS}d`
    });

// Returns { userId, version, issuedAt } or null. Only HS256 is accepted, so a forged
// token with algorithm "none" (or any other) is rejected.
const verifySession = (token) => {
    const secret = getSecret();

    if (!secret || typeof token !== "string") return null;

    try {
        const payload = jwt.verify(token, secret, { algorithms: ["HS256"], issuer: ISSUER, audience: AUDIENCE });

        if (typeof payload.sub !== "string" || typeof payload.v !== "number") return null;

        return { userId: payload.sub, version: payload.v, issuedAt: payload.iat };
    } catch {
        return null;
    }
};

// Active people stay signed in: a token older than a day is swapped for a fresh one.
// A device nobody uses for 7 days simply expires.
const needsRefresh = (issuedAt, nowMs = Date.now()) => nowMs / 1000 - issuedAt > REFRESH_AFTER_SECONDS;

// Owner accounts: a comma-separated list of Google emails in ADMIN_EMAILS.
const adminEmails = () =>
    (process.env.ADMIN_EMAILS || "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);

const isAdminUser = (user) =>
    Boolean(user?.emailVerified && typeof user.email === "string" && adminEmails().includes(user.email.toLowerCase()));

// The only user fields the browser ever sees.
const publicUser = (user) => ({
    id: String(user._id),
    name: user.name || user.email,
    email: user.email,
    picture: user.picture || null,
    isAdmin: isAdminUser(user)
});

module.exports = {
    isConfigured,
    signSession,
    verifySession,
    needsRefresh,
    adminEmails,
    isAdminUser,
    publicUser,
    SESSION_DAYS
};
