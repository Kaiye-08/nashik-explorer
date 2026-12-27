const crypto = require("crypto");
const { authenticate } = require("./auth");
const { adminEmails, isAdminUser, isConfigured } = require("../services/session");

const MIN_TOKEN_LENGTH = 8;

// Hashing first gives both values the same length, which timingSafeEqual requires,
// and means the comparison time doesn't leak anything about the real token.
const digest = (value) => crypto.createHash("sha256").update(String(value)).digest();

// Protects /api/admin/*. Two ways in:
//   1. Signed in with a Google account whose email is listed in ADMIN_EMAILS (preferred).
//   2. The shared ADMIN_TOKEN password, sent in the x-admin-token header (fallback).
// With neither configured, the admin API is simply switched off.
const adminAuth = async (req, res, next) => {
    try {
        const expectedToken = process.env.ADMIN_TOKEN;
        const tokenEnabled = Boolean(expectedToken) && expectedToken.length >= MIN_TOKEN_LENGTH;
        const accountsEnabled = isConfigured() && adminEmails().length > 0;

        if (!tokenEnabled && !accountsEnabled) {
            return res.status(503).json({
                message: "The admin dashboard isn't switched on. Set ADMIN_EMAILS (with Google sign-in) or ADMIN_TOKEN (at least 8 characters) in server/.env."
            });
        }

        const givenToken = req.get("x-admin-token");
        let sessionMessage = null;

        if (accountsEnabled && req.get("authorization")) {
            const result = await authenticate(req);

            if (!result.status) {
                if (isAdminUser(result.user)) {
                    req.user = result.user;
                    return next();
                }

                return res.status(403).json({ message: "This Google account isn't an admin." });
            }

            sessionMessage = result.message;
        }

        if (tokenEnabled && givenToken !== undefined) {
            if (crypto.timingSafeEqual(digest(givenToken), digest(expectedToken))) {
                return next();
            }

            return res.status(401).json({ message: "Wrong admin token." });
        }

        return res.status(401).json({
            message: sessionMessage || (accountsEnabled
                ? "Sign in with an admin Google account" + (tokenEnabled ? " or enter the admin token." : ".")
                : "Wrong admin token.")
        });
    } catch (error) {
        console.error("Admin check failed: ", error.message);
        res.status(500).json({ message: "Something went wrong. Please try again." });
    }
};

module.exports = adminAuth;
