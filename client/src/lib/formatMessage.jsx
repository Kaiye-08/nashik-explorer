import { Fragment } from "react";

// Turns the planner's reply into React nodes: **text** becomes bold and "* item"
// bullets become "- item". Built from React elements (never raw HTML), so
// nothing the model writes can inject markup into the page.
export default function formatMessage(text) {
    if (typeof text !== "string") return null;

    const cleaned = text.replace(/^[ \t]*\*[ \t]+/gm, "- ");

    return cleaned.split(/(\*\*[^*\n]+?\*\*)/g).map((part, index) => {
        if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }

        return <Fragment key={index}>{part}</Fragment>;
    });
}
