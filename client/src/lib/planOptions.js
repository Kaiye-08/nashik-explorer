// The planner's chips. The `key`s must match the lists in server/controllers/aiController.js.
export const TRIP_LENGTHS = [
    { key: "half-day", label: "Half day" },
    { key: "1", label: "1 day" },
    { key: "2", label: "2 days" },
    { key: "3", label: "3 days" }
];

export const TRAVELLERS = [
    { key: "solo", label: "Solo" },
    { key: "couple", label: "Couple" },
    { key: "family", label: "Family with kids" },
    { key: "friends", label: "Friends" },
    { key: "seniors", label: "With seniors" }
];

export const INTERESTS = [
    { key: "temples", label: "Temples & spirituality" },
    { key: "nature", label: "Nature & waterfalls" },
    { key: "history", label: "History, forts & museums" },
    { key: "wine", label: "Wine & leisure" },
    { key: "trekking", label: "Trekking & adventure" }
];

export const DEFAULT_PLAN = { days: "1", group: "", interests: [], includeSaved: true };

const labelOf = (list, key) => list.find((option) => option.key === key)?.label;

// Short summary shown as the visitor's chat bubble, e.g. "Plan: 2 days · Family with kids · Temples & spirituality"
export const describePlan = (plan, savedCount = 0) => {
    const parts = [labelOf(TRIP_LENGTHS, plan.days) || "1 day"];

    if (plan.group) parts.push(labelOf(TRAVELLERS, plan.group));
    if (plan.interests.length) parts.push(plan.interests.map((key) => labelOf(INTERESTS, key)).filter(Boolean).join(", "));
    if (plan.includeSaved && savedCount > 0) parts.push(`incl. ${savedCount} saved`);

    return `Plan: ${parts.join(" · ")}`;
};
