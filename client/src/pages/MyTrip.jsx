import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import TripList from "../components/TripList";
import useAuth from "../hooks/useAuth";
import useTrip from "../hooks/useTrip";
import { API_URL } from "../lib/api";
import { MAX_ROUTE_PLACES, MAX_TRIP, buildRouteUrl } from "../lib/trip";

function MyTrip() {
    const { slugs, remove, clear } = useTrip();
    const { status: authStatus } = useAuth();
    const [places, setPlaces] = useState([]);
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        const controller = new AbortController();

        fetch(`${API_URL}/api/places`, { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : Promise.reject(new Error("Failed to fetch places"))))
            .then((data) => {
                setPlaces(data);
                setStatus("ready");
            })
            .catch((error) => {
                if (error.name !== "AbortError") setStatus("error");
            });

        return () => controller.abort();
    }, []);

    // Keep the order the visitor saved them in; ignore any place that no longer exists.
    const saved = slugs.map((slug) => places.find((place) => place.slug === slug)).filter(Boolean);
    const routeUrl = buildRouteUrl(saved);

    return (
        <main className="trip-page">
            <div className="trip-container">
                <p className="eyebrow">YOUR SHORTLIST</p>
                <h1>My Trip</h1>

                {status === "loading" && slugs.length > 0 && <p className="trip-note">Loading your places…</p>}
                {status === "error" && <p className="planner-error" role="alert">Could not load your places. Please try again.</p>}

                {slugs.length === 0 ? (
                    <div className="trip-empty">
                        <p>You haven't saved any places yet.</p>
                        <p>Tap the ♡ on any place to add it here, then plan a route or ask the AI to build a day around it.</p>
                        <Link to="/places" className="details-button">Explore places</Link>
                    </div>
                ) : (
                    status === "ready" && (
                        <>
                            <p className="trip-note">
                                {saved.length} of {MAX_TRIP} places saved.{" "}
                                {authStatus === "signedIn" ? (
                                    "Synced to your account."
                                ) : (
                                    <>Saved on this device only. <Link to="/signin?next=/trip">Sign in with Google</Link> to keep them on all your devices.</>
                                )}
                            </p>

                            <TripList places={saved} onRemove={remove} />

                            <div className="trip-actions">
                                {routeUrl && (
                                    <a href={routeUrl} target="_blank" rel="noreferrer" className="details-button">
                                        Open route in Google Maps ↗
                                    </a>
                                )}
                                <Link to="/planner" className="details-button trip-ai-link">✨ Plan this with AI</Link>
                                <button type="button" className="trip-clear" onClick={clear}>Clear all</button>
                            </div>

                            {saved.length > MAX_ROUTE_PLACES && (
                                <p className="travel-disclaimer">
                                    Google Maps routes can include up to {MAX_ROUTE_PLACES} stops, so the route covers your first {MAX_ROUTE_PLACES}.
                                </p>
                            )}
                            <p className="travel-disclaimer">
                                The route starts from your current location and visits places in the order you saved them.
                            </p>
                        </>
                    )
                )}
            </div>
        </main>
    );
}

export default MyTrip;
