// "My Trip": the places a visitor has saved. Kept in this browser only (localStorage).
export const TRIP_KEY = "ne_trip";
export const MAX_TRIP = 15;

export const loadTrip = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(TRIP_KEY));

        return Array.isArray(saved)
            ? [...new Set(saved.filter((slug) => typeof slug === "string"))].slice(0, MAX_TRIP)
            : [];
    } catch {
        return [];
    }
};

export const saveTrip = (slugs) => {
    try {
        localStorage.setItem(TRIP_KEY, JSON.stringify(slugs));
    } catch {
        // storage blocked or full: the trip just won't persist
    }
};

// Google Maps allows 9 stops between the start and the destination in this kind of link.
export const MAX_ROUTE_PLACES = 10;

// One Google Maps route through the saved places, in the order they were saved.
// No start point is set, so Maps begins from the visitor's current location.
// Uses Google's free "Maps URLs" links: no API key involved.
export const buildRouteUrl = (places) => {
    const stops = places
        .filter((place) => Number.isFinite(place.location?.latitude) && Number.isFinite(place.location?.longitude))
        .slice(0, MAX_ROUTE_PLACES)
        .map((place) => `${place.location.latitude},${place.location.longitude}`);

    if (stops.length === 0) return null;

    const params = new URLSearchParams({
        api: "1",
        destination: stops[stops.length - 1],
        travelmode: "driving"
    });

    if (stops.length > 1) {
        params.set("waypoints", stops.slice(0, -1).join("|"));
    }

    return `https://www.google.com/maps/dir/?${params.toString()}`;
};

// When someone signs in on a device that already has saved places, keep both lists:
// their account's places first, then anything saved on this device that isn't there yet.
export const mergeTrips = (accountSlugs, deviceSlugs) =>
    [...new Set([...accountSlugs, ...deviceSlugs])].slice(0, MAX_TRIP);

// Remembers "this load is a fresh sign-in, so merge" for the next page load in this tab only.
const MERGE_FLAG = "ne_merge_trip";

export const markMergeOnNextLoad = () => {
    try {
        sessionStorage.setItem(MERGE_FLAG, "1");
    } catch {
        // without session storage we simply replace instead of merge
    }
};

export const takeMergeFlag = () => {
    try {
        const set = sessionStorage.getItem(MERGE_FLAG) === "1";
        sessionStorage.removeItem(MERGE_FLAG);
        return set;
    } catch {
        return false;
    }
};
