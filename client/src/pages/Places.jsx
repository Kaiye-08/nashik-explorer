import { useEffect, useMemo, useState } from "react";
import PlaceCard from "../components/PlaceCard";
import usePopularity from "../hooks/usePopularity";
import { API_URL } from "../lib/api";
import { SORT_OPTIONS, filterPlaces, sortPlaces } from "../lib/placeFilters";

function Places() {
    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [sortKey, setSortKey] = useState("featured");
    const popularity = usePopularity();

    useEffect(() => {
        fetch(`${API_URL}/api/places`).then((response) => {
            if (!response.ok) {
                throw new Error("Failed to fetch places");
            }
            return response.json();
        })
        .then((data) => {
            setPlaces(data);
            setLoading(false);
        })
        .catch((error) => {
            console.error(error);
            setError("Could not load places.");
            setLoading(false);
        });
    }, []);

    // Categories come from the data, most common first (Religious, Historical, ...)
    const categories = useMemo(() => {
        const counts = new Map();
        places.forEach((place) => counts.set(place.category, (counts.get(place.category) || 0) + 1));

        return ["All", ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name)];
    }, [places]);

    const visiblePlaces = useMemo(
        () => sortPlaces(filterPlaces(places, { term: searchTerm, category: selectedCategory }), sortKey, popularity.bySlug),
        [places, searchTerm, selectedCategory, sortKey, popularity.bySlug]
    );

    // "Most popular" and "Trending" only appear once there is real data to sort by,
    // so they never look like a broken alphabetical sort.
    const popularityValues = Object.values(popularity.bySlug);
    const sortOptions = SORT_OPTIONS.filter((option) => {
        if (option.key === "popular") return popularityValues.some((item) => item.popularityScore !== null);
        if (option.key === "trending") return popularityValues.some((item) => item.trending);

        return true;
    });

    const hasFilters = searchTerm.trim() !== "" || selectedCategory !== "All" || sortKey !== "featured";

    const clearFilters = () => {
        setSearchTerm("");
        setSelectedCategory("All");
        setSortKey("featured");
    };

    if (loading) {
        return <h1>Loading Places...</h1>;
    }

    if (error) {
        return <h1>{error}</h1>;
    }

    return (
        <main>
            <section className="places-page">
                <h1>Explore Places</h1>

                <p>
                    Discover some of the best places to visit in and around Nashik.
                </p>

                <div className="search-container">
                    <input
                    type="search"
                    placeholder="Search by name, type or area"
                    aria-label="Search places"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <div className="filter-row">
                    <span className="filter-label">Category</span>
                    <div className="category-filters">
                        {categories.map((category) => (
                            <button
                                key={category}
                                type="button"
                                className={category === selectedCategory ? "chip-active" : ""}
                                aria-pressed={category === selectedCategory}
                                onClick={() => setSelectedCategory(category)}
                            >
                                {category}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="filter-row">
                    <span className="filter-label">Sort by</span>
                    <div className="category-filters">
                        {sortOptions.map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                className={option.key === sortKey ? "chip-active" : ""}
                                aria-pressed={option.key === sortKey}
                                onClick={() => setSortKey(option.key)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                <p className="results-count" aria-live="polite">
                    Showing {visiblePlaces.length} of {places.length} places
                    {hasFilters && (
                        <button type="button" className="clear-filters" onClick={clearFilters}>Clear filters</button>
                    )}
                </p>

                {visiblePlaces.length === 0 ? (
                    <p className="no-results">No places match your search. Try a different word or clear the filters.</p>
                ) : (
                    <div className="places-grid">
                        {visiblePlaces.map((place) => (
                            <PlaceCard key={place._id} place={place} stats={popularity.bySlug[place.slug]} />
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Places;
