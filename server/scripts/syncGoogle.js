// Pulls Google rating + review count for every place and stores them on the Place document.
//
//   cd server
//   npm run sync:google              -> update everything
//   npm run sync:google -- --dry-run -> print what would change, write nothing
//
// Needs GOOGLE_MAPS_API_KEY in server/.env, with "Places API (New)" enabled in Google Cloud.
// Re-run it regularly (e.g. weekly via a Render cron job): Google's terms limit how long
// their data may be stored, so don't treat these numbers as permanent.
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config();

const connectDB = require("../config/db");
const Place = require("../models/Place");

const API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const DRY_RUN = process.argv.includes("--dry-run");

// Used to keep searches inside the Nashik region.
const NASHIK_CENTER = { latitude: 20.0, longitude: 73.78 };
const SEARCH_RADIUS_METERS = 50000;

// Warn when our stored pin is further than this from Google's pin.
const PIN_MISMATCH_KM = 1.5;

const haversineKm = (a, b) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b.latitude - a.latitude);
    const dLng = toRad(b.longitude - a.longitude);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;

    return 6371 * 2 * Math.asin(Math.sqrt(h));
};

const googleFetch = async (url, options) => {
    const response = await fetch(url, options);

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Google API ${response.status}: ${text.slice(0, 300)}`);
    }

    return response.json();
};

const findPlace = (place) =>
    googleFetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": API_KEY,
            "X-Goog-FieldMask": "places.id,places.displayName,places.rating,places.userRatingCount,places.location"
        },
        body: JSON.stringify({
            textQuery: `${place.name}, Nashik, Maharashtra`,
            maxResultCount: 1,
            locationBias: {
                circle: { center: NASHIK_CENTER, radius: SEARCH_RADIUS_METERS }
            }
        })
    }).then((data) => data.places?.[0] || null);

const getPlaceDetails = (googlePlaceId) =>
    googleFetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(googlePlaceId)}`, {
        headers: {
            "X-Goog-Api-Key": API_KEY,
            "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,location"
        }
    });

const run = async () => {
    if (!API_KEY) {
        console.error("GOOGLE_MAPS_API_KEY is missing. Add it to server/.env first.");
        process.exit(1);
    }

    await connectDB();

    const places = await Place.find();
    const warnings = [];
    let updated = 0;

    for (const place of places) {
        try {
            const googlePlace = place.googlePlaceId
                ? await getPlaceDetails(place.googlePlaceId)
                : await findPlace(place);

            if (!googlePlace) {
                warnings.push(`${place.name}: no match found on Google`);
                continue;
            }

            const rating = googlePlace.rating ?? null;
            const reviewCount = googlePlace.userRatingCount ?? null;
            const googleName = googlePlace.displayName?.text || "?";

            console.log(
                `${place.name}  ->  "${googleName}"  rating ${rating ?? "n/a"}  reviews ${reviewCount ?? "n/a"}`
            );

            if (googlePlace.location) {
                const km = haversineKm(
                    { latitude: place.location.latitude, longitude: place.location.longitude },
                    googlePlace.location
                );

                if (km > PIN_MISMATCH_KM) {
                    warnings.push(
                        `${place.name}: stored pin is ${km.toFixed(1)} km from Google's pin ` +
                        `(Google: ${googlePlace.location.latitude}, ${googlePlace.location.longitude}). Check seed.js.`
                    );
                }
            }

            if (!DRY_RUN) {
                place.googlePlaceId = googlePlace.id;
                place.googleRating = rating ?? undefined;
                place.googleReviewCount = reviewCount ?? undefined;
                place.googleSyncedAt = new Date();
                await place.save();
                updated += 1;
            }
        } catch (error) {
            warnings.push(`${place.name}: ${error.message}`);
        }
    }

    console.log(`\n${DRY_RUN ? "Dry run: nothing saved." : `Updated ${updated} of ${places.length} places.`}`);

    if (warnings.length) {
        console.log("\nThings to check:");
        warnings.forEach((warning) => console.log(`  - ${warning}`));
    }
};

run()
    .catch((error) => {
        console.error("Sync failed:", error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.connection.close());
