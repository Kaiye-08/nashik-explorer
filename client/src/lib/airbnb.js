// Builds links to Airbnb's own search pages. We don't fetch or show Airbnb
// listings (Airbnb has no public API for that), we just send visitors there.
const AIRBNB_HOST = "https://www.airbnb.co.in";

export const STAY_RADIUS_OPTIONS = [5, 10, 25];

// Search the map area around the place: a square roughly `radiusKm` out in each direction.
export const getAirbnbAreaUrl = (place, radiusKm = 10) => {
    const { latitude, longitude } = place.location;
    const dLat = radiusKm / 111;
    const dLng = radiusKm / (111 * Math.cos((latitude * Math.PI) / 180));
    const zoom = radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : 11;

    const params = new URLSearchParams({
        ne_lat: (latitude + dLat).toFixed(5),
        ne_lng: (longitude + dLng).toFixed(5),
        sw_lat: (latitude - dLat).toFixed(5),
        sw_lng: (longitude - dLng).toFixed(5),
        zoom: String(zoom),
        search_by_map: "true"
    });

    return `${AIRBNB_HOST}/s/homes?${params.toString()}`;
};

// Fallback: a plain search by name, e.g. /s/Ramkund--Nashik--Maharashtra--India/homes
export const getAirbnbNameUrl = (place) => {
    const slugPart = (text) => text.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    const query = [place.name, "Nashik", "Maharashtra", "India"].map(slugPart).join("--");

    return `${AIRBNB_HOST}/s/${query}/homes`;
};
