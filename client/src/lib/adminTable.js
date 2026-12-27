export const COLUMNS = [
    { key: "name", label: "Place", type: "text" },
    { key: "category", label: "Category", type: "text" },
    { key: "popularityScore", label: "Score", type: "number" },
    { key: "views7", label: "Visits 7d", type: "number" },
    { key: "growthPercent", label: "Trend", type: "number" },
    { key: "views30", label: "Visits 30d", type: "number" },
    { key: "directionClicks30", label: "Directions", type: "number" },
    { key: "stayClicks30", label: "Stay clicks", type: "number" },
    { key: "googleRating", label: "Google ★", type: "number" },
    { key: "googleReviewCount", label: "Reviews", type: "number" }
];

const isEmpty = (value) => value === null || value === undefined;

// Empty values always go to the bottom, whichever way the column is sorted.
export const sortRows = (rows, key, direction = "desc") => {
    const column = COLUMNS.find((c) => c.key === key);
    const factor = direction === "asc" ? 1 : -1;

    return [...rows].sort((a, b) => {
        const x = a[key];
        const y = b[key];

        if (isEmpty(x) && isEmpty(y)) return a.name.localeCompare(b.name);
        if (isEmpty(x)) return 1;
        if (isEmpty(y)) return -1;

        const result = column?.type === "text" ? String(x).localeCompare(String(y)) : x - y;

        return result * factor || a.name.localeCompare(b.name);
    });
};

// A cell starting with = + - @ can be run as a formula by Excel, so it gets a leading apostrophe.
const csvCell = (value) => {
    if (isEmpty(value)) return "";

    let text = String(value);

    if (/^[=+\-@]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;

    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (rows) =>
    [COLUMNS.map((c) => c.label), ...rows.map((row) => COLUMNS.map((c) => row[c.key]))]
        .map((line) => line.map(csvCell).join(","))
        .join("\n");
