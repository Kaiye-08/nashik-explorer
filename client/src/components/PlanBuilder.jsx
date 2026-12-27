import { INTERESTS, TRAVELLERS, TRIP_LENGTHS } from "../lib/planOptions";

function Chip({ active, onClick, children }) {
    return (
        <button type="button" className={`plan-chip${active ? " plan-chip-active" : ""}`} aria-pressed={active} onClick={onClick}>
            {children}
        </button>
    );
}

// The "control bar" for the trip planner: pick options, press the big button.
function PlanBuilder({ value, onChange, savedCount, onGenerate, loading }) {
    const set = (patch) => onChange({ ...value, ...patch });

    const toggleInterest = (key) =>
        set({
            interests: value.interests.includes(key)
                ? value.interests.filter((item) => item !== key)
                : [...value.interests, key]
        });

    return (
        <section className="plan-builder" aria-label="Build your plan">
            <div className="plan-row">
                <span className="plan-label">How long?</span>
                <div className="plan-chips">
                    {TRIP_LENGTHS.map((option) => (
                        <Chip key={option.key} active={value.days === option.key} onClick={() => set({ days: option.key })}>
                            {option.label}
                        </Chip>
                    ))}
                </div>
            </div>

            <div className="plan-row">
                <span className="plan-label">Who's going?</span>
                <div className="plan-chips">
                    {TRAVELLERS.map((option) => (
                        <Chip
                            key={option.key}
                            active={value.group === option.key}
                            onClick={() => set({ group: value.group === option.key ? "" : option.key })}
                        >
                            {option.label}
                        </Chip>
                    ))}
                </div>
            </div>

            <div className="plan-row">
                <span className="plan-label">What do you enjoy? <small>(pick any)</small></span>
                <div className="plan-chips">
                    {INTERESTS.map((option) => (
                        <Chip key={option.key} active={value.interests.includes(option.key)} onClick={() => toggleInterest(option.key)}>
                            {option.label}
                        </Chip>
                    ))}
                </div>
            </div>

            <div className="plan-footer">
                {savedCount > 0 ? (
                    <label className="plan-saved">
                        <input
                            type="checkbox"
                            checked={value.includeSaved}
                            onChange={(event) => set({ includeSaved: event.target.checked })}
                        />
                        Include my {savedCount} saved {savedCount === 1 ? "place" : "places"}
                    </label>
                ) : (
                    <span className="plan-hint">Tip: save places with ♡ and the plan can include them.</span>
                )}

                <button type="button" className="plan-generate" onClick={onGenerate} disabled={loading}>
                    {loading ? "Planning…" : "✨ Generate my plan"}
                </button>
            </div>
        </section>
    );
}

export default PlanBuilder;
