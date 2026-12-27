// Small badges + Google rating shown on a place card.
function PopularityMeta({ stats }) {
    if (!stats) return null;

    const { badges, googleRating, googleReviewCount } = stats;
    const hasRating = typeof googleRating === "number";

    if (!badges.length && !hasRating) return null;

    return (
        <div className="pop-chips">
            {badges.includes("popular") && <span className="pop-chip pop-chip-popular">⭐ Popular</span>}
            {badges.includes("trending") && <span className="pop-chip pop-chip-trending">🔥 Trending</span>}
            {hasRating && (
                <span className="pop-rating" title="Rating on Google">
                    ★ {googleRating.toFixed(1)}
                    {typeof googleReviewCount === "number" && (
                        <span className="pop-rating-count"> ({googleReviewCount.toLocaleString("en-IN")})</span>
                    )}
                </span>
            )}
        </div>
    );
}

export default PopularityMeta;
