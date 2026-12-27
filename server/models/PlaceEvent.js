const mongoose = require("mongoose");

// One row per tracked visitor action. Rows are anonymous (random visitor id,
// no IP address stored) and are deleted automatically after ~13 months.
const placeEventSchema = new mongoose.Schema({
    slug: {
        type: String,
        required: true,
        trim: true
    },

    type: {
        type: String,
        required: true,
        enum: ["view", "directions", "stay"]
    },

    visitorId: {
        type: String,
        required: true
    },

    createdAt: {
        type: Date,
        default: Date.now,
        expires: 60 * 60 * 24 * 400
    }
});

placeEventSchema.index({ createdAt: -1, slug: 1, type: 1 });
placeEventSchema.index({ visitorId: 1, slug: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model("PlaceEvent", placeEventSchema);
