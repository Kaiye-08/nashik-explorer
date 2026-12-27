function Sparkline({ daily }) {
    const max = Math.max(...daily.map((day) => day.views));

    if (max === 0) {
        return <p className="pop-empty">No visits recorded in the last 30 days yet.</p>;
    }

    const width = 300;
    const height = 56;
    const step = width / (daily.length - 1);
    const points = daily
        .map((day, index) => `${(index * step).toFixed(1)},${(height - 4 - (day.views / max) * (height - 8)).toFixed(1)}`)
        .join(" ");

    return (
        <svg
            className="pop-sparkline"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Daily visits to this page over the last 30 days"
        >
            <polyline points={points} fill="none" stroke="#28583b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    );
}

function PopularityPanel({ stats }) {
    if (!stats) return null;

    const hasScore = stats.popularityScore !== null;
    const hasRating = typeof stats.googleRating === "number";
    const sources = [
        stats.meta?.usesGoogleData ? "Google ratings and review counts" : null,
        stats.meta?.usesSiteData ? "visits to this website" : null
    ].filter(Boolean).join(" and ");

    return (
        <section className="pop-panel">
            <div className="section-heading-row">
                <div>
                    <p className="eyebrow">HOW POPULAR IS IT?</p>
                    <h2>Popularity</h2>
                </div>
                {stats.badges.length > 0 && (
                    <div className="pop-chips">
                        {stats.badges.includes("popular") && <span className="pop-chip pop-chip-popular">⭐ Popular</span>}
                        {stats.badges.includes("trending") && <span className="pop-chip pop-chip-trending">🔥 Trending</span>}
                    </div>
                )}
            </div>

            <div className="pop-grid">
                <article className="pop-card pop-score-card">
                    {hasScore ? (
                        <>
                            <div className="pop-score"><strong>{stats.popularityScore}</strong><span>/100</span></div>
                            <p>Ranked <b>#{stats.rank}</b> of {stats.totalRanked} places</p>
                        </>
                    ) : (
                        <p className="pop-empty">Not enough data yet. Popularity appears as visitors explore the site.</p>
                    )}
                </article>

                <article className="pop-card">
                    <span className="pop-label">Visits to this page</span>
                    <div className="pop-stat-row">
                        <div><strong>{stats.views7}</strong><span>last 7 days</span></div>
                        <div><strong>{stats.views30}</strong><span>last 30 days</span></div>
                    </div>
                    {stats.growthPercent !== null && (
                        <p className={stats.growthPercent >= 0 ? "pop-up" : "pop-down"}>
                            {stats.growthPercent >= 0 ? "▲" : "▼"} {Math.abs(stats.growthPercent)}% vs the week before
                        </p>
                    )}
                </article>

                {stats.meta?.usesGoogleData && (
                    <article className="pop-card">
                        <span className="pop-label">On Google</span>
                        {hasRating ? (
                            <div className="pop-stat-row">
                                <div><strong>★ {stats.googleRating.toFixed(1)}</strong><span>rating</span></div>
                                <div>
                                    <strong>{(stats.googleReviewCount ?? 0).toLocaleString("en-IN")}</strong>
                                    <span>reviews</span>
                                </div>
                            </div>
                        ) : (
                            <p className="pop-empty">No Google rating available yet.</p>
                        )}
                    </article>
                )}
            </div>

            <div className="pop-card pop-chart-card">
                <span className="pop-label">Daily visits, last 30 days</span>
                <Sparkline daily={stats.daily} />
            </div>

            {sources && (
                <p className="travel-disclaimer">
                    The popularity score blends {sources}. It is a guide, not an official ranking.
                </p>
            )}
        </section>
    );
}

export default PopularityPanel;
