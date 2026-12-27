const mongoose = require("mongoose");
const User = require("../models/User");
const { isConfigured, verifySession } = require("../services/session");

const readBearer = (req) => {
    const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
    return match ? match[1].trim() : null;
};

// Works out who is making the request. Returns { user, session } or { status, message }.
// A token is only good if its signature is valid AND the person still exists AND they haven't
// pressed "sign out everywhere" since it was issued.
const authenticate = async (req) => {
    const token = readBearer(req);

    if (!token) return { status: 401, message: "Please sign in." };

    const session = verifySession(token);

    if (!session || !mongoose.isValidObjectId(session.userId)) {
        return { status: 401, message: "Your session has expired. Please sign in again." };
    }

    const user = await User.findById(session.userId).lean();

    if (!user || (user.tokenVersion || 0) !== session.version) {
        return { status: 401, message: "Your session has expired. Please sign in again." };
    }

    return { user, session };
};

const requireAuth = async (req, res, next) => {
    try {
        if (!isConfigured()) {
            return res.status(503).json({ message: "Sign-in isn't switched on yet." });
        }

        const result = await authenticate(req);

        if (result.status) {
            return res.status(result.status).json({ message: result.message });
        }

        req.user = result.user;
        req.session = result.session;
        next();
    } catch (error) {
        console.error("Auth check failed: ", error.message);
        res.status(500).json({ message: "Something went wrong. Please try again." });
    }
};

module.exports = { requireAuth, authenticate };
