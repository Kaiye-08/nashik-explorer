import { useState } from "react";
import { STAY_RADIUS_OPTIONS, getAirbnbAreaUrl, getAirbnbNameUrl } from "../lib/airbnb";

function StayNearby({ place, onStayClick }) {
    const [radius, setRadius] = useState(10);

    return (
        <section className="stay-section">
            <div className="section-heading-row">
                <div>
                    <p className="eyebrow">PLAN YOUR STAY</p>
                    <h2>Stay near {place.name}</h2>
                </div>
            </div>

            <div className="stay-card">
                <p>
                    Browse homestays and rentals around this destination on Airbnb. Pick how far from{" "}
                    {place.name} you're willing to stay:
                </p>

                <div className="stay-radius" role="group" aria-label="Search radius">
                    {STAY_RADIUS_OPTIONS.map((km) => (
                        <button
                            key={km}
                            type="button"
                            className={km === radius ? "stay-radius-active" : ""}
                            aria-pressed={km === radius}
                            onClick={() => setRadius(km)}
                        >
                            Within {km} km
                        </button>
                    ))}
                </div>

                <div className="stay-actions">
                    <a
                        href={getAirbnbAreaUrl(place, radius)}
                        target="_blank"
                        rel="noreferrer"
                        className="details-button"
                        onClick={onStayClick}
                    >
                        Search stays on Airbnb ↗
                    </a>
                    <a
                        href={getAirbnbNameUrl(place)}
                        target="_blank"
                        rel="noreferrer"
                        className="stay-secondary"
                        onClick={onStayClick}
                    >
                        or search by area name
                    </a>
                </div>

                <p className="travel-disclaimer">
                    Opens Airbnb's own search in a new tab, where you'll see current availability and prices.
                    Nashik Explorer isn't affiliated with Airbnb.
                </p>
            </div>
        </section>
    );
}

export default StayNearby;
