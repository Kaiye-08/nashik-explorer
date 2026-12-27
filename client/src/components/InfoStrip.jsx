import { Link } from "react-router-dom";

// Three quick facts under the hero, linking to the main features.
function InfoStrip({ placeCount }) {
    return (
        <section className="info-strip" aria-label="Highlights">
            <Link to="/places" className="info-item">
                <span className="info-icon" aria-hidden="true">📍</span>
                <span>
                    <strong>{placeCount} places mapped</strong>
                    <small>Temples, forts, waterfalls and more</small>
                </span>
            </Link>

            <Link to="/planner" className="info-item">
                <span className="info-icon" aria-hidden="true">🧭</span>
                <span>
                    <strong>AI trip planner</strong>
                    <small>Pick your interests, get a day plan</small>
                </span>
            </Link>

            <Link to="/trip" className="info-item">
                <span className="info-icon" aria-hidden="true">♡</span>
                <span>
                    <strong>Build your own trip</strong>
                    <small>Save places and open a route in Maps</small>
                </span>
            </Link>
        </section>
    );
}

export default InfoStrip;
