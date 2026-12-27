import { Link } from "react-router-dom";

function TripList({ places, onRemove }) {
    return (
        <ol className="trip-list">
            {places.map((place, index) => {
                const cbs = place.distancesFromOrigins?.cbs;

                return (
                    <li key={place.slug} className="trip-item">
                        <span className="trip-number" aria-hidden="true">{index + 1}</span>

                        {place.images?.[0] ? (
                            <img src={place.images[0]} alt="" loading="lazy" />
                        ) : (
                            <div className="trip-thumb-placeholder" aria-hidden="true">◈</div>
                        )}

                        <div className="trip-item-body">
                            <Link to={`/places/${place.slug}`}>{place.name}</Link>
                            <span>
                                {place.category}
                                {cbs?.distanceKm != null ? ` · ${cbs.distanceKm} km from CBS` : ""}
                                {place.bestTimeToVisit ? ` · Best: ${place.bestTimeToVisit}` : ""}
                            </span>
                        </div>

                        <button
                            type="button"
                            className="trip-remove"
                            onClick={() => onRemove(place.slug)}
                            aria-label={`Remove ${place.name} from My Trip`}
                        >
                            Remove
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}

export default TripList;
