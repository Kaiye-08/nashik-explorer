const User = require("../models/User");
const { verifyGoogleCredential } = require("../services/googleVerify");
const { isConfigured, signSession, needsRefresh, publicUser } = require("../services/session");

const MAX_CREDENTIAL_LENGTH = 4096;

const upsertUser = async (identity, now) => {
    const update = {
        $set: {
            email: identity.email,
            emailVerified: identity.emailVerified,
            name: identity.name,
            picture: identity.picture,
            lastLoginAt: now
        }
    };

    return User.findOneAndUpdate({ googleId: identity.googleId }, update, { upsert: true, new: true }).lean();
};

// POST /api/auth/google  { credential }  ->  { token, user }
const googleSignIn = async (req, res) => {
    try {
        if (!isConfigured()) {
            return res.status(503).json({ message: "Sign-in isn't switched on yet." });
        }

        const credential = req.body?.credential;

        if (typeof credential !== "string" || credential.length < 20 || credential.length > MAX_CREDENTIAL_LENGTH) {
            return res.status(400).json({ message: "Missing Google sign-in details." });
        }

        let identity;

        try {
            identity = await verifyGoogleCredential(credential);
        } catch (error) {
            console.error("Google credential rejected: ", error.message);
            return res.status(401).json({ message: "Google sign-in couldn't be verified. Please try again." });
        }

        if (!identity.googleId || !identity.email || !identity.emailVerified) {
            return res.status(403).json({ message: "Your Google email address isn't verified, so we can't sign you in." });
        }

        let user;

        try {
            user = await upsertUser(identity, new Date());
        } catch (error) {
            // Two sign-ins for a brand-new account at the same instant: the second one loses the
            // race to create it. Trying once more finds the account the first one created.
            if (error?.code !== 11000) throw error;
            user = await upsertUser(identity, new Date());
        }

        res.status(200).json({ token: signSession(user), user: publicUser(user) });
    } catch (error) {
        console.error("Error during Google sign-in: ", error.message);
        res.status(500).json({ message: "Something went wrong while signing you in." });
    }
};

// GET /api/me  ->  { user, token? }   (token only when the old one is due a refresh)
const me = (req, res) => {
    const response = { user: publicUser(req.user) };

    if (needsRefresh(req.session.issuedAt)) {
        response.token = signSession(req.user);
    }

    res.status(200).json(response);
};

// POST /api/me/logout-all  -> every token issued so far stops working
const logoutEverywhere = async (req, res) => {
    try {
        await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
        res.status(200).json({ ok: true });
    } catch (error) {
        console.error("Error signing out everywhere: ", error.message);
        res.status(500).json({ message: "Something went wrong. Please try again." });
    }
};

// DELETE /api/me  -> removes the account and its saved trip. Visit statistics are anonymous
// and were never linked to the account, so there is nothing else to delete.
const deleteAccount = async (req, res) => {
    try {
        await User.deleteOne({ _id: req.user._id });
        res.status(200).json({ ok: true });
    } catch (error) {
        console.error("Error deleting account: ", error.message);
        res.status(500).json({ message: "Something went wrong. Please try again." });
    }
};

module.exports = { googleSignIn, me, logoutEverywhere, deleteAccount };
