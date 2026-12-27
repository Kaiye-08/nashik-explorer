export const SORT_OPTIONS = [
    { key: "featured", label: "Featured" },
    { key: "popular", label: "Most popular" },
    { key: "trending", label: "Trending" },
    { key: "nearest", label: "Nearest to city" },
    { key: "az", label: "A–Z" }
];

// Matches the search text against name, summary, category and address.
export const filterPlaces = (places, { term = "", category = "All" } = {}) => {
    const query = term.trim().toLowerCase();

    return places.filter((place) => {
        if (category !== "All" && place.category !== category) return false;
        if (!query) return true;

        return [place.name, place.shortDescription, place.category, place.address].some(
            (field) => typeof field === "string" && field.toLowerCase().includes(query)
        );
    });
};

const compare = (a, b) => (a === b ? 0 : a < b ? -1 : 1);

// Never changes the array it is given. `statsBySlug` comes from usePopularity().
export const sortPlaces = (places, sortKey, statsBySlug = {}) => {
    const list = [...places];
    const byName = (a, b) => a.name.localeCompare(b.name);
    const score = (place) => statsBySlug[place.slug]?.popularityScore ?? -1;
    const views7 = (place) => statsBySlug[place.slug]?.views7 ?? 0;
    const trending = (place) => (statsBySlug[place.slug]?.trending ? 1 : 0);
    const cbsKm = (place) => place.distancesFromOrigins?.cbs?.distanceKm ?? Number.POSITIVE_INFINITY;

    switch (sortKey) {
        case "popular":
            return list.sort((a, b) => compare(score(b), score(a)) || byName(a, b));
        case "trending":
            return list.sort((a, b) => compare(trending(b), trending(a)) || compare(views7(b), views7(a)) || byName(a, b));
        case "nearest":
            return list.sort((a, b) => compare(cbsKm(a), cbsKm(b)) || byName(a, b));
        case "az":
            return list.sort(byName);
        default:
            return list;
    }
};
