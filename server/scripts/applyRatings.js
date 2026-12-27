// Copies the Google ratings you typed into data/googleRatings.json onto the Place documents.
// No Google API key or billing needed.
//
//   cd server
//   npm run apply:ratings              -> save to the database
//   npm run apply:ratings -- --dry-run -> only show what would be saved
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config();

const connectDB = require("../config/db");
const Place = require("../models/Place");
const { parseRatings } = require("../services/ratingsImport");

const DRY_RUN = process.argv.includes("--dry-run");
const FILE = path.join(__dirname, "..", "data", "googleRatings.json");

const run = async () => {
    let data;

    try {
        data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    } catch (error) {
        console.error(`Could not read ${FILE}: ${error.message}`);
        process.exitCode = 1;
        return;
    }

    await connectDB();

    const places = await Place.find({}, "slug name").lean();
    const { valid, skipped, problems, asOf } = parseRatings(data, places.map((place) => place.slug));

    for (const item of valid) {
        console.log(`${item.slug}: ${item.rating} stars, ${item.reviews.toLocaleString("en-IN")} reviews`);

        if (!DRY_RUN) {
            await Place.updateOne(
                { slug: item.slug },
                { $set: { googleRating: item.rating, googleReviewCount: item.reviews, googleSyncedAt: asOf } }
            );
        }
    }

    console.log(
        `\n${DRY_RUN ? "Dry run: nothing saved." : `Saved ${valid.length} ratings.`} ` +
        `${skipped.length} places left blank (skipped).`
    );

    if (problems.length) {
        console.log("\nThings to fix in data/googleRatings.json:");
        problems.forEach((problem) => console.log(`  - ${problem}`));
    }
};

run()
    .catch((error) => {
        console.error("Import failed:", error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.connection.close());
