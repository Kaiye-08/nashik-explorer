// Deletes ONE place from the database by its slug. Re-running seed.js never deletes places,
// so use this when you remove a place from seed.js (for example, a duplicate).
//
//   cd server
//   npm run remove:place -- dudhsagar-waterfall
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config();

const connectDB = require("../config/db");
const Place = require("../models/Place");

const slug = (process.argv[2] || "").trim();

const run = async () => {
    if (!slug || slug.startsWith("-")) {
        console.error("Tell me which place to remove, e.g.: npm run remove:place -- dudhsagar-waterfall");
        process.exitCode = 1;
        return;
    }

    await connectDB();

    const place = await Place.findOne({ slug }, "slug name").lean();

    if (!place) {
        console.log(`No place with the slug "${slug}" in the database. Nothing was deleted.`);
        return;
    }

    await Place.deleteOne({ slug });
    console.log(`Deleted "${place.name}" (${place.slug}).`);
    console.log("Visitors who saved it in My Trip won't see it any more; their list just skips it.");
};

run()
    .catch((error) => {
        console.error("Failed:", error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.connection.close());
