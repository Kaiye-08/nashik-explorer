const mongoose = require("mongoose");

// One row per person who signed in with Google. No passwords exist anywhere:
// Google proves who the person is, we only keep the basics below.
const userSchema = new mongoose.Schema(
    {
        // Google's permanent id for the account (the "sub" claim). Emails can change, this doesn't.
        googleId: { type: String, required: true, unique: true },

        email: { type: String, required: true, lowercase: true, trim: true, maxlength: 320 },
        emailVerified: { type: Boolean, default: false },
        name: { type: String, trim: true, maxlength: 200 },
        picture: { type: String, maxlength: 1000 },

        // "My Trip" saved places, kept in sync across the person's devices.
        trip: { type: [String], default: [] },

        // Bumping this number signs the person out of every device at once.
        tokenVersion: { type: Number, default: 0 },

        lastLoginAt: { type: Date }
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
