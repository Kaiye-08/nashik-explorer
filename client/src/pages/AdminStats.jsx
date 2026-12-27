import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminDashboard from "../components/admin/AdminDashboard";
import useAuth from "../hooks/useAuth";
import { API_URL } from "../lib/api";

const TOKEN_KEY = "ne_admin_token";

const readToken = () => {
    try {
        return sessionStorage.getItem(TOKEN_KEY) || "";
    } catch {
        return "";
    }
};

const writeToken = (token) => {
    try {
        if (token) sessionStorage.setItem(TOKEN_KEY, token);
        else sessionStorage.removeItem(TOKEN_KEY);
    } catch {
        // storage blocked: you'll just be asked again on refresh
    }
};

// Signed in as an admin Google account: `request` adds the session. Otherwise the shared admin token is used.
const fetchDashboard = async ({ token, request }) => {
    try {
        const response = token
            ? await fetch(`${API_URL}/api/admin/dashboard`, { headers: { "x-admin-token": token } })
            : await request("/api/admin/dashboard");
        const body = await response.json().catch(() => ({}));

        if (response.ok) return { ok: true, data: body };

        return { ok: false, status: response.status, message: body.message || "Could not load the dashboard." };
    } catch {
        return { ok: false, status: 0, message: "Could not reach the server." };
    }
};

// Analytics page at /admin. It isn't linked anywhere on the site.
function AdminStats() {
    const auth = useAuth();
    const isAdminSession = auth.status === "signedIn" && Boolean(auth.user?.isAdmin);

    const [token, setToken] = useState(readToken);
    const [input, setInput] = useState("");
    const [status, setStatus] = useState(() => (readToken() ? "loading" : "locked"));
    const [data, setData] = useState(null);
    const [message, setMessage] = useState("");
    const [reloads, setReloads] = useState(0);

    // Keep this page out of search engines.
    useEffect(() => {
        const meta = document.createElement("meta");
        meta.name = "robots";
        meta.content = "noindex";
        document.head.appendChild(meta);

        return () => meta.remove();
    }, []);

    useEffect(() => {
        if (auth.status === "loading") return undefined;
        if (!isAdminSession && !token) return undefined;

        let cancelled = false;

        fetchDashboard(isAdminSession ? { request: auth.request } : { token }).then((result) => {
            if (cancelled) return;

            if (result.ok) {
                setData(result.data);
                setStatus("ready");
            } else if (result.status === 401 || result.status === 403) {
                if (!isAdminSession) {
                    writeToken("");
                    setToken("");
                }
                setMessage(result.message);
                setStatus("locked");
            } else {
                setMessage(result.message);
                setStatus("error");
            }
        });

        return () => {
            cancelled = true;
        };
    }, [token, reloads, isAdminSession, auth.status, auth.request]);

    const handleUnlock = (event) => {
        event.preventDefault();

        const trimmed = input.trim();

        if (!trimmed) return;

        writeToken(trimmed);
        setMessage("");
        setStatus("loading");
        setInput("");
        setToken(trimmed);
        setReloads((count) => count + 1);
    };

    const handleRefresh = () => {
        setStatus("loading");
        setReloads((count) => count + 1);
    };

    const handleSignOut = () => {
        writeToken("");
        setToken("");
        setData(null);
        setMessage("");
        setStatus("locked");

        if (isAdminSession) auth.signOut();
    };

    // While we're still finding out who is signed in (or fetching as an admin), show "Loading…", not the password box.
    const view = auth.status === "loading" || (isAdminSession && status === "locked") ? "loading" : status;

    return (
        <main className="admin-page">
            {view === "locked" && (
                <form className="admin-gate" onSubmit={handleUnlock}>
                    <p className="admin-eyebrow">NASHIK EXPLORER · ANALYTICS</p>
                    <h1>Owner access</h1>
                    <p className="admin-muted">
                        Own the site? <Link to="/signin?next=/admin">Sign in with your admin Google account</Link>.
                    </p>
                    {auth.status === "signedIn" && !isAdminSession && (
                        <p className="admin-muted">
                            You're signed in as {auth.user?.email}, which isn't an admin account.
                        </p>
                    )}
                    <p className="admin-muted">Or enter the admin token from the server's settings.</p>
                    <input
                        type="password"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        autoComplete="off"
                        aria-label="Admin token"
                        placeholder="Admin token"
                    />
                    {message && <p className="admin-error" role="alert">{message}</p>}
                    <button type="submit" disabled={!input.trim()}>Open dashboard</button>
                </form>
            )}

            {view === "loading" && <p className="admin-muted admin-center">Loading…</p>}

            {view === "error" && (
                <div className="admin-gate">
                    <p className="admin-error" role="alert">{message}</p>
                    <button type="button" onClick={handleRefresh}>Try again</button>
                    <button type="button" className="admin-secondary" onClick={handleSignOut}>Sign out</button>
                </div>
            )}

            {view === "ready" && data && (
                <AdminDashboard data={data} onRefresh={handleRefresh} onSignOut={handleSignOut} />
            )}
        </main>
    );
}

export default AdminStats;
