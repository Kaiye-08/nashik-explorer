import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PlanBuilder from "../components/PlanBuilder";
import usePopularity from "../hooks/usePopularity";
import useTrip from "../hooks/useTrip";
import { API_URL } from "../lib/api";
import formatMessage from "../lib/formatMessage";
import { DEFAULT_PLAN, describePlan } from "../lib/planOptions";

// Questions the catalogue can really answer: season, distance and (once there is data) popularity.
const QUICK_QUESTIONS = [
    "Which places are closest to the city centre?",
    "What is best to visit in winter?",
    "Which places are best to visit in the monsoon?"
];
const POPULAR_QUESTION = "What are the most popular places right now?";

const MAX_LENGTH = 500;
const MAX_MUST_INCLUDE = 10;

function Planner() {
    const { slugs } = useTrip();
    const popularity = usePopularity();
    const [plan, setPlan] = useState(DEFAULT_PLAN);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, loading]);

    // Either free text (text) or the chip choices (preferences). `display` is what the visitor sees as their message.
    const send = async ({ text = "", preferences = null, display }) => {
        const message = text.trim();

        if (loading || (!preferences && !message)) return;

        const history = messages.map(({ role, content }) => ({ role, content }));

        setMessages((current) => [...current, { role: "user", content: display ?? message }]);
        setInput("");
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/ai/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message, preferences, history })
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong. Please try again.");
            }

            if (typeof data.reply !== "string" || !data.reply.trim()) {
                throw new Error("The trip planner sent an unexpected answer. Please try again.");
            }

            setMessages((current) => [
                ...current,
                { role: "assistant", content: data.reply, places: Array.isArray(data.places) ? data.places : [] }
            ]);
        } catch (sendError) {
            setError(sendError.message || "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const generate = () =>
        send({
            preferences: {
                days: plan.days,
                group: plan.group,
                interests: plan.interests,
                mustInclude: plan.includeSaved ? slugs.slice(0, MAX_MUST_INCLUDE) : []
            },
            display: describePlan(plan, slugs.length)
        });

    const handleSubmit = (event) => {
        event.preventDefault();
        send({ text: input });
    };

    const hasConversation = messages.length > 0 || loading || error;
    const quickQuestions = popularity.mostPopular.length > 0
        ? [POPULAR_QUESTION, ...QUICK_QUESTIONS.slice(0, 2)]
        : QUICK_QUESTIONS;

    return (
        <main className="planner-page">
            <div className="planner-container">
                <p className="eyebrow">AI TRIP PLANNER</p>
                <h1>Plan your Nashik trip</h1>
                <p className="planner-intro">
                    Pick what suits you and press generate. I'll build a plan from the places on Nashik Explorer,
                    using what's popular right now.
                </p>

                <PlanBuilder
                    value={plan}
                    onChange={setPlan}
                    savedCount={slugs.length}
                    onGenerate={generate}
                    loading={loading}
                />

                {!hasConversation && (
                    <div className="planner-quick">
                        <span>Or just ask:</span>
                        {quickQuestions.map((question) => (
                            <button key={question} type="button" onClick={() => send({ text: question })}>
                                {question}
                            </button>
                        ))}
                    </div>
                )}

                {hasConversation && (
                    <div className="planner-chat" aria-live="polite">
                        {messages.map((message, index) => (
                            <div key={index} className={`planner-message planner-${message.role}`}>
                                <p>{message.role === "assistant" ? formatMessage(message.content) : message.content}</p>
                                {message.places?.length > 0 && (
                                    <div className="planner-links">
                                        {message.places.map((place) => (
                                            <Link key={place.slug} to={`/places/${place.slug}`}>
                                                {place.name} ↗
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && <div className="planner-message planner-assistant planner-thinking">Thinking…</div>}
                        {error && <div className="planner-error" role="alert">{error}</div>}
                        <div ref={bottomRef} />
                    </div>
                )}

                <form className="planner-form" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        value={input}
                        maxLength={MAX_LENGTH}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder={hasConversation ? "Ask a follow-up, e.g. make day 2 more relaxed" : "Or type your own question"}
                        aria-label="Your question"
                    />
                    <button type="submit" disabled={loading || !input.trim()}>Ask</button>
                </form>

                <p className="travel-disclaimer">
                    Answers are AI-generated from this site's information and may contain mistakes. Check timings,
                    prices and routes locally before you travel.
                </p>
            </div>
        </main>
    );
}

export default Planner;
