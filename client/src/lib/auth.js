// Our own session token lives in this browser (localStorage). The server checks it on every request.
const SESSION_KEY = "ne_session";

export const loadToken = () => {
    try {
        return localStorage.getItem(SESSION_KEY) || "";
    } catch {
        return "";
    }
};

export const saveToken = (token) => {
    try {
        if (token) localStorage.setItem(SESSION_KEY, token);
        else localStorage.removeItem(SESSION_KEY);
    } catch {
        // storage blocked: the person stays signed in until they close the tab
    }
};

// Where to go after signing in. Only same-site paths are allowed, so a crafted link like
// /signin?next=https://evil.example or ?next=//evil.example can't send anyone elsewhere.
export const safeNextPath = (value, fallback = "/account") => {
    if (typeof value !== "string") return fallback;
    if (!/^\/(?![/\\])/.test(value)) return fallback;
    if ([...value].some((character) => character.charCodeAt(0) < 32)) return fallback;
    if (value.startsWith("/signin")) return fallback;

    return value;
};

export const firstName = (user) => (user?.name || user?.email || "").trim().split(/\s+/)[0];
