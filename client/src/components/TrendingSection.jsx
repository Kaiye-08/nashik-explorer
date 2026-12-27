import { Link } from "react-router-dom";

const growthLabel = (item) => {
    if (item.growthPercent !== null && item.growthPercent > 0) {
        return `+${item.growthPercent}% visits this week`;
    }

    return `${item.views7} visits this week`;
};

function MiniCard({ item, caption, rank }) {
    return (
        <Link to={`/places/${item.slug}`} className="mini-card">
            {item.image ? (
                <img src={item.image} alt="" loading="lazy" />
            ) : (
                <div className="mini-card-placeholder" aria-hidden="true">◈</div>
            )}
            <div className="mini-card-body">
                <span className="mini-card-category">{item.category}</span>
                <strong>
                    {rank ? <span className="mini-card-rank">#{rank}</span> : null}
                    {item.name}
                </strong>
                <span className="mini-card-caption">{caption}</span>
            </div>
        </Link>
    );
}

// "Trending this week" + "Most popular". Renders nothing until there is data to show.
function TrendingSection({ trending, mostPopular, meta }) {
    const hasTrending = trending.length > 0;
    const hasPopular = mostPopular.length > 0;

    if (!hasTrending && !hasPopular) return null;

    const sourceNote = [
        meta?.usesGoogleData ? "Google ratings" : null,
        meta?.usesSiteData ? "visits to this website" : null
    ].filter(Boolean).join(" and ");

    return (
        <section className="insights-section">
            {hasTrending && (
                <div className="insights-block">
                    <p className="eyebrow">LIVE FROM THE SITE</p>
                    <h2>🔥 Trending in Nashik this week</h2>
                    <div className="mini-grid">
                        {trending.slice(0, 4).map((item) => (
                            <MiniCard key={item.slug} item={item} caption={growthLabel(item)} />
                        ))}
                    </div>
                </div>
            )}

            {hasPopular && (
                <div className="insights-block">
                    <p className="eyebrow">VISITOR FAVOURITES</p>
                    <h2>⭐ Most popular places</h2>
                    <div className="mini-grid">
                        {mostPopular.slice(0, 4).map((item, index) => (
                            <MiniCard
                                key={item.slug}
                                item={item}
                                rank={index + 1}
                                caption={`Popularity ${item.popularityScore}/100`}
                            />
                        ))}
                    </div>
                    {sourceNote && <p className="insights-note">Based on {sourceNote}.</p>}
                </div>
            )}
        </section>
    );
}

export default TrendingSection;
