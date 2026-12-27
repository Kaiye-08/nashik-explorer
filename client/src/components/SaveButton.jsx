import useTrip from "../hooks/useTrip";

// "Save to My Trip" toggle. variant "icon" is the heart on a card; "full" is the labelled button.
function SaveButton({ slug, name, variant = "icon" }) {
    const { has, toggle, isFull } = useTrip();
    const saved = has(slug);
    const blocked = !saved && isFull;

    const label = saved
        ? `Remove ${name} from My Trip`
        : blocked
            ? "My Trip is full (15 places)"
            : `Save ${name} to My Trip`;

    const handleClick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!blocked) toggle(slug);
    };

    return (
        <button
            type="button"
            className={`save-btn save-btn-${variant}${saved ? " is-saved" : ""}`}
            aria-pressed={saved}
            aria-label={variant === "icon" ? label : undefined}
            title={label}
            disabled={blocked}
            onClick={handleClick}
        >
            {variant === "icon" ? (
                <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
            ) : saved ? (
                "✓ Saved to My Trip"
            ) : (
                "+ Save to My Trip"
            )}
        </button>
    );
}

export default SaveButton;
