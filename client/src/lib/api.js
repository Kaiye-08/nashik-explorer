export const API_URL = import.meta.env.VITE_API_URL;

const VISITOR_KEY = "ne_visitor_id";

// A random anonymous id kept in this browser, used only to avoid counting the
// same person's repeat views twice. It is not linked to a name, email or IP address.
const getVisitorId = () => {
    try {
        let id = localStorage.getItem(VISITOR_KEY);

        if (!id) {
            id =
                typeof crypto !== "undefined" && crypto.randomUUID
                    ? crypto.randomUUID()
                    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
            localStorage.setItem(VISITOR_KEY, id);
        }

        return id;
    } catch {
        return null; // storage blocked (private mode etc.): just skip tracking
    }
};

// type: "view" | "directions" | "stay". Fire-and-forget: never blocks or breaks the page.
export const trackEvent = (slug, type) => {
    const visitorId = getVisitorId();

    if (!visitorId || !slug) return;

    fetch(`${API_URL}/api/stats/event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, type, visitorId }),
        keepalive: true
    }).catch(() => {});
};
