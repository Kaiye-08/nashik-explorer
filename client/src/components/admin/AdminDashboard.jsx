import { useMemo, useState } from "react";
import { COLUMNS, sortRows, toCsv } from "../../lib/adminTable";

const formatNumber = (value) => (value ?? 0).toLocaleString("en-IN");

const shortDate = (isoDay) =>
    new Date(`${isoDay}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function Kpi({ label, value, note, tone }) {
    return (
        <article className="admin-kpi">
            <span className="admin-kpi-label">{label}</span>
            <strong>{value}</strong>
            {note && <span className={`admin-kpi-note${tone ? ` admin-${tone}` : ""}`}>{note}</span>}
        </article>
    );
}

function VisitsChart({ daily }) {
    const width = 720;
    const height = 210;
    const pad = { left: 44, right: 12, top: 14, bottom: 28 };
    const max = Math.max(1, ...daily.map((day) => day.views));
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const x = (index) => pad.left + (index * innerW) / (daily.length - 1);
    const y = (value) => pad.top + (1 - value / max) * innerH;

    const line = daily.map((day, index) => `${x(index).toFixed(1)},${y(day.views).toFixed(1)}`).join(" ");
    const area = `M${x(0)},${y(0)} L${line.replaceAll(" ", " L")} L${x(daily.length - 1)},${y(0)} Z`;
    const ticks = [0, Math.round(max / 2), max];
    const labelIndexes = [0, Math.floor((daily.length - 1) / 2), daily.length - 1];

    return (
        <svg
            className="admin-chart"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Daily visits over the last 30 days. Highest day: ${max} visits.`}
        >
            {ticks.map((tick) => (
                <g key={tick}>
                    <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="admin-grid" />
                    <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" className="admin-axis">{tick}</text>
                </g>
            ))}
            <path d={area} className="admin-area" />
            <polyline points={line} className="admin-line" fill="none" />
            {labelIndexes.map((index) => (
                <text
                    key={index}
                    x={x(index)}
                    y={height - 8}
                    textAnchor={index === 0 ? "start" : index === daily.length - 1 ? "end" : "middle"}
                    className="admin-axis"
                >
                    {shortDate(daily[index].date)}
                </text>
            ))}
        </svg>
    );
}

function PlacesTable({ rows }) {
    const [sort, setSort] = useState({ key: "views30", direction: "desc" });
    const sorted = useMemo(() => sortRows(rows, sort.key, sort.direction), [rows, sort]);

    const changeSort = (key, type) =>
        setSort((current) =>
            current.key === key
                ? { key, direction: current.direction === "desc" ? "asc" : "desc" }
                : { key, direction: type === "text" ? "asc" : "desc" }
        );

    const cell = (column, row) => {
        const value = row[column.key];

        if (column.key === "name") return row.name;
        if (value === null || value === undefined) return "–";
        if (column.key === "growthPercent") return `${value > 0 ? "+" : ""}${value}%`;
        if (column.key === "googleRating") return Number(value).toFixed(1);
        if (column.type === "number") return formatNumber(value);

        return value;
    };

    return (
        <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        {COLUMNS.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                                aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                            >
                                <button type="button" onClick={() => changeSort(column.key, column.type)}>
                                    {column.label}
                                    {sort.key === column.key && <span aria-hidden="true">{sort.direction === "asc" ? " ▲" : " ▼"}</span>}
                                </button>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {sorted.map((row) => (
                        <tr key={row.slug}>
                            {COLUMNS.map((column) => (
                                <td
                                    key={column.key}
                                    className={
                                        column.key === "growthPercent" && typeof row.growthPercent === "number"
                                            ? row.growthPercent >= 0 ? "admin-up" : "admin-down"
                                            : undefined
                                    }
                                >
                                    {cell(column, row)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function AdminDashboard({ data, onRefresh, onSignOut }) {
    const { totals, daily, places, generatedAt } = data;

    const downloadCsv = () => {
        const blob = new Blob([`\ufeff${toCsv(places)}`], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `nashik-explorer-stats-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const growth = totals.growthPercent;

    return (
        <div className="admin-dashboard">
            <header className="admin-header">
                <div>
                    <p className="admin-eyebrow">NASHIK EXPLORER · ANALYTICS</p>
                    <h1>Site overview</h1>
                    <p className="admin-muted">Last 30 days · updated {new Date(generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <div className="admin-header-actions">
                    <button type="button" onClick={onRefresh}>Refresh</button>
                    <button type="button" onClick={downloadCsv}>Download CSV</button>
                    <button type="button" onClick={onSignOut}>Sign out</button>
                </div>
            </header>

            <section className="admin-kpis" aria-label="Key numbers">
                <Kpi
                    label="Visits · last 7 days"
                    value={formatNumber(totals.views7)}
                    note={growth === null ? "Not enough history to compare" : `${growth >= 0 ? "▲" : "▼"} ${Math.abs(growth)}% vs the week before`}
                    tone={growth === null ? undefined : growth >= 0 ? "up" : "down"}
                />
                <Kpi label="Visits · last 30 days" value={formatNumber(totals.views30)} note="Page views of place pages" />
                <Kpi label="Unique visitors · 30 days" value={formatNumber(totals.uniqueVisitors30)} note="Distinct browsers" />
                <Kpi label="Direction clicks · 30 days" value={formatNumber(totals.directionClicks30)} note="“Get directions” taps" />
                <Kpi label="Stay clicks · 30 days" value={formatNumber(totals.stayClicks30)} note="“Search stays” taps" />
                {totals.ratedPlaces > 0 && (
                    <Kpi
                        label="Google ratings entered"
                        value={`${totals.ratedPlaces} / ${totals.places}`}
                        note={totals.ratedPlaces < totals.places ? "Fill in data/googleRatings.json" : "All places rated"}
                        tone={totals.ratedPlaces < totals.places ? "down" : "up"}
                    />
                )}
            </section>

            <section className="admin-panel">
                <h2>Daily visits</h2>
                <p className="admin-muted">Page views across all place pages, per day.</p>
                <VisitsChart daily={daily} />
            </section>

            <section className="admin-panel">
                <h2>Places</h2>
                <p className="admin-muted">Click a column heading to sort. Score blends Google ratings and site visits.</p>
                <PlacesTable rows={places} />
            </section>

            <p className="admin-muted admin-footnote">
                A visit is counted once per browser, per place, every 30 minutes. Numbers refresh about once a minute.
            </p>
        </div>
    );
}

export default AdminDashboard;
